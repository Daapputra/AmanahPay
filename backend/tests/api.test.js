process.env.NODE_ENV = 'test';
process.env.DB_CLIENT = 'memory';

const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const path = require('path');
const fs = require('fs');

const { initDatabase, getPool, closeDatabase } = require('../src/config/db');
const { seedDatabase } = require('../src/db/seed');
const { encryptSensitive, decryptSensitive } = require('../src/utils/crypto');
const app = require('../src/app');

let adminToken = '';
let staffToken = '';
let muzakki1Token = '';
let mustahik1Token = '';

test.before(async () => {
  const { pool } = await initDatabase({ forceMemory: true });
  await seedDatabase(pool);

  const loginAs = async (email) => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'AmanahDemo#2026' });
    assert.equal(res.status, 200);
    return res.body.token;
  };

  adminToken = await loginAs('admin@amanahzis.demo');
  staffToken = await loginAs('staff@amanahzis.demo');
  muzakki1Token = await loginAs('muzakki1@amanahzis.demo');
  mustahik1Token = await loginAs('mustahik1@amanahzis.demo');
});

test.after(async () => {
  await closeDatabase();
});

test('1. AES-256-GCM encryption & tamper resistance', () => {
  const secret = '3201010000009999';
  const encrypted = encryptSensitive(secret);
  assert.ok(encrypted.startsWith('v1:'));
  assert.ok(!encrypted.includes(secret));
  assert.equal(decryptSensitive(encrypted), secret);

  // Tamper ciphertext should fail GCM auth tag verification
  const parts = encrypted.split(':');
  const tampered = `${parts[0]}:${parts[1]}:${parts[2]}:${'ff'.repeat(parts[3].length / 2)}`;
  assert.throws(() => decryptSensitive(tampered));
});

test('2. Public summary exposes ONLY aggregate data without PII', async () => {
  const res = await request(app).get('/api/dashboard/public-summary');
  assert.equal(res.status, 200);
  const raw = JSON.stringify(res.body);
  assert.ok(res.body.summary.totalZakat > 0);
  assert.ok(!raw.includes('Ahmad Fauzan'));
  assert.ok(!raw.includes('Hasan Basri'));
  assert.ok(!raw.includes('3201020000002081'));
});

test('3. Registration enforces role restrictions (blocks self-registering as admin)', async () => {
  const blocked = await request(app).post('/api/auth/register').send({
    role: 'admin',
    fullName: 'Fake Admin',
    email: 'fakeadmin@amanahzis.demo',
    password: 'Password123!',
  });
  assert.equal(blocked.status, 400);

  const regMuzakki = await request(app).post('/api/auth/register').send({
    role: 'muzakki',
    fullName: 'Zaid Al-Khair',
    email: 'zaid.demo@amanahzis.demo',
    password: 'Password123!',
    nik: '3201010000005555',
    phone: '081234567890',
    address: 'Jl. Amanah Demo No. 1',
    occupation: 'Arsitek',
  });
  assert.equal(regMuzakki.status, 201);
  assert.equal(regMuzakki.body.user.role, 'muzakki');

  // Verify database does NOT store plaintext fullName or NIK
  const pool = getPool();
  const dbRow = await pool.query('SELECT full_name_enc, nik_enc FROM muzakki_profiles WHERE user_id = $1', [
    regMuzakki.body.user.id,
  ]);
  assert.ok(!dbRow.rows[0].full_name_enc.includes('Zaid'));
  assert.ok(!dbRow.rows[0].nik_enc.includes('3201010000005555'));
});

test('4. RBAC blocks cross-role & unauthorized sensitive access (Larangan Tajassus)', async () => {
  // Muzakki cannot view audit logs or assistance
  const r1 = await request(app).get('/api/audit-logs').set('Authorization', `Bearer ${muzakki1Token}`);
  assert.equal(r1.status, 403);

  const r2 = await request(app).get('/api/assistance').set('Authorization', `Bearer ${muzakki1Token}`);
  assert.equal(r2.status, 403);

  // Mustahik cannot access transactions list
  const r3 = await request(app).get('/api/transactions').set('Authorization', `Bearer ${mustahik1Token}`);
  assert.equal(r3.status, 403);

  // Operational Admin (can_view_sensitive = false) CANNOT decrypt sensitive mustahik details
  const r4 = await request(app)
    .get('/api/assistance/1/sensitive')
    .set('Authorization', `Bearer ${staffToken}`);
  assert.equal(r4.status, 403);

  // Authorized Admin (can_view_sensitive = true) CAN decrypt & audit log records it
  const r5 = await request(app)
    .get('/api/assistance/1/sensitive')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(r5.status, 200);
  assert.equal(r5.body.sensitiveDetails.fullName, 'Hasan Basri');
  assert.ok(r5.body.sensitiveDetails.economicCondition.monthlyIncome > 0);
});

test('5. ZISWAF transaction creation, verification, and receipt isolation', async () => {
  const catRes = await request(app).get('/api/transactions/categories');
  const firstCatId = catRes.body.categories[0].id;

  const createRes = await request(app)
    .post('/api/transactions')
    .set('Authorization', `Bearer ${muzakki1Token}`)
    .send({
      categoryId: firstCatId,
      amount: 750000,
      paymentMethod: 'QRIS Syariah',
      notes: 'Zakat simpanan pribadi',
    });
  assert.equal(createRes.status, 201);
  const newTxId = createRes.body.transaction.id;

  // Admin verifies transaction
  const verifyRes = await request(app)
    .patch(`/api/transactions/${newTxId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'verified' });
  assert.equal(verifyRes.status, 200);

  // Muzakki 1 can download their own receipt
  const receiptRes = await request(app)
    .get(`/api/transactions/${newTxId}/receipt`)
    .set('Authorization', `Bearer ${muzakki1Token}`);
  assert.equal(receiptRes.status, 200);
  assert.equal(receiptRes.body.receipt.amount, 750000);

  // Muzakki 1 CANNOT download Muzakki 2's receipt (seeded tx id 3 belongs to muzakki2)
  const otherReceipt = await request(app)
    .get('/api/transactions/3/receipt')
    .set('Authorization', `Bearer ${muzakki1Token}`);
  assert.equal(otherReceipt.status, 403);
});

test('6. Assistance application with encrypted economic info, review & distribution', async () => {
  const catRes = await request(app).get('/api/transactions/categories');
  const catId = catRes.body.categories[3].id;

  // Create tiny valid PNG header buffer for upload test
  const samplePng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const applyRes = await request(app)
    .post('/api/assistance')
    .set('Authorization', `Bearer ${mustahik1Token}`)
    .field('categoryId', String(catId))
    .field('requestedAmount', '1200000')
    .field('urgencyLevel', 'tinggi')
    .field('purposeSummary', 'Biaya sekolah semester genap')
    .field('monthlyIncome', '950000')
    .field('dependents', '4')
    .field('housingStatus', 'Kontrak petak')
    .field('employmentStatus', 'Buruh harian')
    .attach('supportingDoc', samplePng, 'surat-keterangan.png');

  assert.equal(applyRes.status, 201);
  const appId = applyRes.body.application.id;

  // Admin approves
  const approveRes = await request(app)
    .patch(`/api/assistance/${appId}/review`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'approved', reviewNotes: 'Layak dibantu' });
  assert.equal(approveRes.status, 200);

  // Admin distributes
  const distRes = await request(app)
    .post(`/api/assistance/${appId}/distribute`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ amount: 1200000, disbursementMethod: 'Transfer Syariah', notes: 'Lunas' });
  assert.equal(distRes.status, 201);

  // Clean up uploaded test file
  const pool = getPool();
  const docRow = await pool.query('SELECT supporting_doc_path FROM assistance_applications WHERE id = $1', [appId]);
  if (docRow.rows[0]?.supporting_doc_path) {
    const fPath = path.join(__dirname, '../uploads', path.basename(docRow.rows[0].supporting_doc_path));
    if (fs.existsSync(fPath)) fs.unlinkSync(fPath);
  }
});

test('7. Privacy Dashboard export, deletion request & anonymization + immutable audit logs', async () => {
  // Register disposable user to test deletion/anonymization
  const reg = await request(app).post('/api/auth/register').send({
    role: 'muzakki',
    fullName: 'Fulan Disposable',
    email: 'disposable@amanahzis.demo',
    password: 'Password123!',
  });
  assert.equal(reg.status, 201);
  const dispToken = reg.body.token;

  const expRes = await request(app)
    .get('/api/privacy/export')
    .set('Authorization', `Bearer ${dispToken}`);
  assert.equal(expRes.status, 200);
  assert.equal(expRes.body.data.profile.fullName, 'Fulan Disposable');

  const delReqRes = await request(app)
    .post('/api/privacy/deletion-request')
    .set('Authorization', `Bearer ${dispToken}`)
    .send({ reason: 'Ingin menghapus data pribadi dari sistem' });
  assert.equal(delReqRes.status, 201);
  const reqId = delReqRes.body.request.id;

  // Admin completes deletion/anonymization
  const procRes = await request(app)
    .patch(`/api/privacy/requests/${reqId}/process`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ decision: 'completed' });
  assert.equal(procRes.status, 200);

  // Deleted/anonymized user can no longer log in
  const loginAgain = await request(app)
    .post('/api/auth/login')
    .send({ email: 'disposable@amanahzis.demo', password: 'Password123!' });
  assert.equal(loginAgain.status, 401);

  // Audit logs contain sensitive access and are immutable
  const auditGet = await request(app)
    .get('/api/audit-logs?sensitiveOnly=true')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(auditGet.status, 200);
  assert.ok(auditGet.body.logs.some((l) => l.action === 'VIEW_SENSITIVE_DATA'));
  assert.ok(auditGet.body.logs.some((l) => l.action === 'SENSITIVE_ACCESS_DENIED'));

  const auditDelete = await request(app)
    .delete('/api/audit-logs/1')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(auditDelete.status, 405);
});

test('8. Filtered transactions, assistance lists, privacy overview & admin access management', async () => {
  const txMuzakki = await request(app)
    .get('/api/transactions?type=zakat&status=verified')
    .set('Authorization', `Bearer ${muzakki1Token}`);
  assert.equal(txMuzakki.status, 200);
  assert.ok(Array.isArray(txMuzakki.body.transactions));

  const txAdmin = await request(app)
    .get('/api/transactions?status=pending')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(txAdmin.status, 200);

  const assistMustahik = await request(app)
    .get('/api/assistance')
    .set('Authorization', `Bearer ${mustahik1Token}`);
  assert.equal(assistMustahik.status, 200);
  assert.ok(assistMustahik.body.applications.length >= 1);

  const distMustahik = await request(app)
    .get('/api/assistance/distributions/list')
    .set('Authorization', `Bearer ${mustahik1Token}`);
  assert.equal(distMustahik.status, 200);

  const privOverview = await request(app)
    .get('/api/privacy/overview')
    .set('Authorization', `Bearer ${mustahik1Token}`);
  assert.equal(privOverview.status, 200);
  assert.equal(privOverview.body.storedData.profile.fullName, 'Hasan Basri');

  const dirAdmin = await request(app)
    .get('/api/profiles/directory')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(dirAdmin.status, 200);
  assert.ok(dirAdmin.body.mustahik.length >= 2);
  // Directory must never expose plaintext NIK or monthlyIncome
  assert.ok(!JSON.stringify(dirAdmin.body).includes('3201020000002081'));

  // Staff admin without sensitive access cannot alter user permissions
  const staffPatch = await request(app)
    .patch('/api/admin/users/3/access')
    .set('Authorization', `Bearer ${staffToken}`)
    .send({ isActive: false });
  assert.equal(staffPatch.status, 403);
});

test('9. Complete 22 ZISWAF programs, category filter & Admin program management', async () => {
  const catRes = await request(app).get('/api/transactions/categories');
  assert.equal(catRes.status, 200);
  const cats = catRes.body.categories;
  assert.equal(cats.length, 22);
  assert.equal(cats.filter((c) => c.ziswaf_type === 'zakat').length, 7);
  assert.equal(cats.filter((c) => c.ziswaf_type === 'infak').length, 5);
  assert.equal(cats.filter((c) => c.ziswaf_type === 'sedekah').length, 5);
  assert.equal(cats.filter((c) => c.ziswaf_type === 'wakaf').length, 5);

  // Muzakki cannot create new program category (RBAC)
  const deniedCreate = await request(app)
    .post('/api/transactions/categories')
    .set('Authorization', `Bearer ${muzakki1Token}`)
    .send({ ziswafType: 'wakaf', name: 'Wakaf Uji', description: 'Deskripsi program uji' });
  assert.equal(deniedCreate.status, 403);

  // Admin can create & toggle program category
  const createdCat = await request(app)
    .post('/api/transactions/categories')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      ziswafType: 'wakaf',
      code: 'WKF-DIGITAL',
      name: 'Wakaf Infrastruktur Digital Dakwah',
      description: 'Pengembangan infrastruktur teknologi dakwah dan pendidikan umat.',
    });
  assert.equal(createdCat.status, 201);

  const filterByCat = await request(app)
    .get(`/api/transactions?categoryId=${cats[0].id}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(filterByCat.status, 200);
});

test('10. Dedicated Mustahik assistance programs & Admin Sharia cash source decision updates stats', async () => {
  const progRes = await request(app).get('/api/assistance/programs');
  assert.equal(progRes.status, 200);
  assert.equal(progRes.body.programs.length, 8);
  const umkmProg = progRes.body.programs.find((p) => p.code === 'BANT-UMKM');
  assert.ok(umkmProg);

  const beforeStats = await request(app).get('/api/dashboard/public-summary');
  const beforeWakafDist = beforeStats.body.summary.chartSeries.find((s) => s.type === 'wakaf').distributed;
  const beforeWakafAvail = beforeStats.body.summary.totalWakaf;

  const submitRes = await request(app)
    .post('/api/assistance')
    .set('Authorization', `Bearer ${mustahik1Token}`)
    .field('programCode', umkmProg.code)
    .field('assistanceProgram', umkmProg.name)
    .field('asnafCategory', 'miskin')
    .field('requestedAmount', '1000000')
    .field('urgencyLevel', 'normal')
    .field('purposeSummary', 'Modal gerobak usaha kuliner mikro')
    .field('monthlyIncome', '800000')
    .field('dependents', '3');
  assert.equal(submitRes.status, 201);
  const newAppId = submitRes.body.application.id;

  // Verify real-time fund balances endpoint & insufficient balance rejection
  const balRes = await request(app)
    .get('/api/assistance/fund-balances')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(balRes.status, 200);
  assert.ok(balRes.body.balances.wakaf.available >= 1000000);

  const overBudgetRes = await request(app)
    .post(`/api/assistance/${newAppId}/decide`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      decision: 'approve_disburse',
      fundingSource: 'wakaf',
      approvedAmount: 999000000,
    });
  assert.equal(overBudgetRes.status, 400);

  // Admin decides approve_disburse using Wakaf Produktif cash source
  const decideRes = await request(app)
    .post(`/api/assistance/${newAppId}/decide`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      decision: 'approve_disburse',
      fundingSource: 'wakaf',
      approvedAmount: 1000000,
      disbursementMethod: 'Transfer Rekening Syariah',
      reviewNotes: 'Disetujui dari kas Wakaf Produktif UMKM.',
    });
  assert.equal(decideRes.status, 201);
  assert.equal(decideRes.body.status, 'disbursed');

  // Verify dashboard public summary chart updated Wakaf distributed amount AND deducted Wakaf available balance
  const afterStats = await request(app).get('/api/dashboard/public-summary');
  const afterWakafDist = afterStats.body.summary.chartSeries.find((s) => s.type === 'wakaf').distributed;
  assert.equal(afterWakafDist, beforeWakafDist + 1000000);
  assert.equal(afterStats.body.summary.totalWakaf, beforeWakafAvail - 1000000);

  // Mustahik sees approvedAmount and reviewNotes in history
  const myApps = await request(app)
    .get('/api/assistance')
    .set('Authorization', `Bearer ${mustahik1Token}`);
  const foundApp = myApps.body.applications.find((a) => a.id === newAppId);
  assert.equal(foundApp.approvedAmount, 1000000);
  assert.equal(foundApp.assistanceProgram, 'Bantuan Modal Usaha Mikro (UMKM)');
  assert.equal(foundApp.fundingSourceType, 'wakaf');
});
