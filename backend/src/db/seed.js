const bcrypt = require('bcryptjs');
const { encryptSensitive, maskName, generateAlias } = require('../utils/crypto');

async function seedDatabase(pool) {
  // 1. Seed roles
  const rolesData = [
    ['admin', 'Pengelola lembaga ZISWAF dengan kontrol verifikasi, penyaluran, dan audit'],
    ['muzakki', 'Muzakki yang menunaikan zakat, infak, sedekah, dan wakaf'],
    ['mustahik', 'Mustahik yang berhak atas penyaluran zakat berdasarkan 8 asnaf'],
  ];

  for (const [name, description] of rolesData) {
    const existing = await pool.query('SELECT id FROM roles WHERE name = $1', [name]);
    if (existing.rowCount === 0) {
      await pool.query('INSERT INTO roles (name, description) VALUES ($1, $2)', [name, description]);
    }
  }

  // 2. Seed / sinkronisasi 22 program zakat_categories lengkap
  const categoriesData = [
    // ZAKAT
    ['ZKT-PENGHASILAN', 'Zakat Penghasilan (Profesi)', 'zakat', 'Zakat profesi atas pendapatan gaji, honorarium, atau jasa keahlian yang mencapai nisab.'],
    ['ZKT-MAAL', 'Zakat Maal (Harta & Tabungan)', 'zakat', 'Zakat atas harta simpanan, tabungan, deposito, atau surat berharga yang memenuhi nisab & haul.'],
    ['ZKT-FITRAH', 'Zakat Fitrah', 'zakat', 'Zakat jiwa yang wajib ditunaikan setiap muslim menjelang Idul Fitri untuk menyucikan jiwa.'],
    ['ZKT-EMAS', 'Zakat Emas & Perak', 'zakat', 'Zakat atas kepemilikan logam mulia emas dan perak yang telah mencapai nisab 85 gram emas dan haul 1 tahun.'],
    ['ZKT-NIAGA', 'Zakat Perniagaan', 'zakat', 'Zakat atas aset usaha perdagangan, inventori barang dagangan, dan piutang lancar usaha.'],
    ['ZKT-PERTANIAN', 'Zakat Pertanian & Peternakan', 'zakat', 'Zakat hasil panen pertanian, perkebunan, serta hewan ternak sesuai ketentuan nisab syariah.'],
    ['ZKT-FIDYAH', 'Fidyah', 'zakat', 'Pengganti kewajiban puasa Ramadhan bagi muslim yang uzur syari permanen berupa memberi makan fakir miskin.'],

    // INFAK
    ['INF-PENDIDIKAN', 'Infak Pendidikan & Beasiswa', 'infak', 'Dana infak terikat untuk beasiswa sekolah, kuliah, dan perlengkapan belajar anak yatim & dhuafa.'],
    ['INF-MASJID', 'Infak Pembangunan & Renovasi Masjid', 'infak', 'Dukungan dana infak untuk pembangunan, pemugaran, dan sarana ibadah masjid/mushola.'],
    ['INF-KESEHATAN', 'Infak Kesehatan & Klinik Dhuafa', 'infak', 'Layanan pengobatan gratis, ambulans umat, dan bantuan biaya medis keluarga prasejahtera.'],
    ['INF-DAKWAH', 'Infak Operasional Dakwah & Yatim', 'infak', 'Pembinaan yatim piatu, pengiriman dai pelosok, dan pemberdayaan literasi Al-Quran.'],
    ['INF-UMUM', 'Infak Umum', 'infak', 'Dana infak tidak terikat untuk disalurkan ke program kemaslahatan umat paling prioritas.'],

    // SEDEKAH
    ['SDK-PANGAN', 'Sedekah Pangan & Jumat Berkah', 'sedekah', 'Distribusi paket sembako keluarga prasejahtera dan hidangan siap saji Jumat Berkah.'],
    ['SDK-BENCANA', 'Sedekah Tanggap Bencana & Kemanusiaan', 'sedekah', 'Bantuan darurat logistik, evakuasi, dan pemulihan pascabencana alam maupun krisis kemanusiaan.'],
    ['SDK-AIR', 'Sedekah Air Bersih & Sumur', 'sedekah', 'Penyediaan pasokan air bersih bagi wilayah terdampak kekeringan dan krisis sanitasi.'],
    ['SDK-JARIYAH', 'Sedekah Jariyah', 'sedekah', 'Sedekah berkelanjutan untuk fasilitas publik, mushaf Al-Quran, dan sarana ilmu bermanfaat.'],
    ['SDK-SUBUH', 'Sedekah Subuh', 'sedekah', 'Program sedekah rutin harian di waktu subuh untuk membantu kebutuhan mendesak fakir miskin.'],

    // WAKAF
    ['WKF-PRODUKTIF', 'Wakaf Produktif UMKM', 'wakaf', 'Wakaf tunai yang dikelola secara produktif untuk permodalan dan pemberdayaan UMKM umat.'],
    ['WKF-MASJID', 'Wakaf Tanah & Pembangunan Masjid', 'wakaf', 'Pembebasan lahan dan pembangunan fisik masjid sebagai aset wakaf abadi umat.'],
    ['WKF-SUMUR', 'Wakaf Sumur & Sarana Air Bersih', 'wakaf', 'Pembangunan sumur bor dan instalasi air bersih permanen untuk masyarakat desa terpencil.'],
    ['WKF-PESANTREN', 'Wakaf Pendidikan & Pesantren', 'wakaf', 'Pembangunan asrama santri, ruang kelas madrasah, dan perpustakaan pesantren.'],
    ['WKF-ALKES', 'Wakaf Alat Kesehatan', 'wakaf', 'Pengadaan alat medis rumah sakit/klinik umat yang manfaatnya terus mengalir bagi pasien dhuafa.'],
  ];

  for (const [code, name, ziswafType, description] of categoriesData) {
    const existing = await pool.query('SELECT id FROM zakat_categories WHERE code = $1', [code]);
    if (existing.rowCount === 0) {
      await pool.query(
        'INSERT INTO zakat_categories (code, name, ziswaf_type, description) VALUES ($1, $2, $3, $4)',
        [code, name, ziswafType, description]
      );
    } else {
      await pool.query(
        'UPDATE zakat_categories SET name = $1, ziswaf_type = $2, description = $3 WHERE code = $4',
        [name, ziswafType, description, code]
      );
    }
  }

  // Sinkronkan email demo lama (@amanahzis.demo -> @amanahpay.demo) pada database yang sudah berjalan
  const demoEmailMigrations = [
    ['admin@amanahzis.demo', 'admin@amanahpay.demo'],
    ['staff@amanahzis.demo', 'staff@amanahpay.demo'],
    ['muzakki1@amanahzis.demo', 'muzakki1@amanahpay.demo'],
    ['muzakki2@amanahzis.demo', 'muzakki2@amanahpay.demo'],
    ['mustahik1@amanahzis.demo', 'mustahik1@amanahpay.demo'],
    ['mustahik2@amanahzis.demo', 'mustahik2@amanahpay.demo'],
  ];
  for (const [oldEmail, newEmail] of demoEmailMigrations) {
    const hasNew = await pool.query('SELECT id FROM users WHERE email = $1', [newEmail]);
    if (hasNew.rowCount === 0) {
      await pool.query('UPDATE users SET email = $1 WHERE email = $2', [newEmail, oldEmail]);
    }
  }

  // Skip user/transaction seeding if users already exist
  const usersCount = await pool.query('SELECT COUNT(*) AS total FROM users');
  if (Number(usersCount.rows[0].total) > 0) {
    return { seeded: false };
  }

  const roleRows = await pool.query('SELECT id, name FROM roles');
  const roleMap = Object.fromEntries(roleRows.rows.map((r) => [r.name, r.id]));

  const catRows = await pool.query('SELECT id, code, ziswaf_type FROM zakat_categories');
  const catMap = Object.fromEntries(catRows.rows.map((c) => [c.code, c]));

  const demoPasswordHash = await bcrypt.hash('AmanahDemo#2026', 10);

  // 3. Seed Demo Users (1 Authorized Admin, 1 Operational Admin without sensitive decrypt permission, 2 Muzakki, 2 Mustahik)
  const adminUtamaRes = await pool.query(
    `INSERT INTO users (role_id, email, password_hash, display_alias, can_view_sensitive, is_active)
     VALUES ($1, $2, $3, $4, $5, TRUE) RETURNING id`,
    [roleMap.admin, 'admin@amanahpay.demo', demoPasswordHash, 'ADM-UTAMA-01', true]
  );
  const adminUtamaId = adminUtamaRes.rows[0].id;

  const adminOpsRes = await pool.query(
    `INSERT INTO users (role_id, email, password_hash, display_alias, can_view_sensitive, is_active)
     VALUES ($1, $2, $3, $4, $5, TRUE) RETURNING id`,
    [roleMap.admin, 'staff@amanahpay.demo', demoPasswordHash, 'ADM-OPS-02', false]
  );
  const adminOpsId = adminOpsRes.rows[0].id;

  const muzakki1Res = await pool.query(
    `INSERT INTO users (role_id, email, password_hash, display_alias, can_view_sensitive, is_active)
     VALUES ($1, $2, $3, $4, FALSE, TRUE) RETURNING id`,
    [roleMap.muzakki, 'muzakki1@amanahpay.demo', demoPasswordHash, generateAlias('MZ', 1041)]
  );
  const muzakki1Id = muzakki1Res.rows[0].id;

  const muzakki2Res = await pool.query(
    `INSERT INTO users (role_id, email, password_hash, display_alias, can_view_sensitive, is_active)
     VALUES ($1, $2, $3, $4, FALSE, TRUE) RETURNING id`,
    [roleMap.muzakki, 'muzakki2@amanahpay.demo', demoPasswordHash, generateAlias('MZ', 1042)]
  );
  const muzakki2Id = muzakki2Res.rows[0].id;

  const mustahik1Res = await pool.query(
    `INSERT INTO users (role_id, email, password_hash, display_alias, can_view_sensitive, is_active)
     VALUES ($1, $2, $3, $4, FALSE, TRUE) RETURNING id`,
    [roleMap.mustahik, 'mustahik1@amanahpay.demo', demoPasswordHash, generateAlias('MH', 2081)]
  );
  const mustahik1Id = mustahik1Res.rows[0].id;

  const mustahik2Res = await pool.query(
    `INSERT INTO users (role_id, email, password_hash, display_alias, can_view_sensitive, is_active)
     VALUES ($1, $2, $3, $4, FALSE, TRUE) RETURNING id`,
    [roleMap.mustahik, 'mustahik2@amanahpay.demo', demoPasswordHash, generateAlias('MH', 2082)]
  );
  const mustahik2Id = mustahik2Res.rows[0].id;

  // 4. Seed Muzakki Profiles (encrypted PII)
  await pool.query(
    `INSERT INTO muzakki_profiles
      (user_id, full_name_enc, nik_enc, phone_enc, address_enc, masked_name, anonymous_alias, occupation, verification_status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'verified')`,
    [
      muzakki1Id,
      encryptSensitive('Ahmad Fauzan'),
      encryptSensitive('3201010000001041'),
      encryptSensitive('081200001041'),
      encryptSensitive('Jl. Melati Demo No. 12, Bandung'),
      maskName('Ahmad Fauzan'),
      'Muzakki #MZ-1041',
      'Insinyur Perangkat Lunak',
    ]
  );

  await pool.query(
    `INSERT INTO muzakki_profiles
      (user_id, full_name_enc, nik_enc, phone_enc, address_enc, masked_name, anonymous_alias, occupation, verification_status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'verified')`,
    [
      muzakki2Id,
      encryptSensitive('Siti Rahmawati'),
      encryptSensitive('3201010000001042'),
      encryptSensitive('081300001042'),
      encryptSensitive('Jl. Kenanga Demo No. 8, Yogyakarta'),
      maskName('Siti Rahmawati'),
      'Muzakki #MZ-1042',
      'Wirausaha Kuliner',
    ]
  );

  // 5. Seed Mustahik Profiles (encrypted PII + economic condition)
  const eco1 = {
    monthlyIncome: 1150000,
    dependents: 4,
    housingStatus: 'Kontrak petak sederhana',
    employmentStatus: 'Pekerja harian lepas',
    notes: 'Membutuhkan dukungan biaya pangan keluarga dan sekolah 2 anak.',
  };
  await pool.query(
    `INSERT INTO mustahik_profiles
      (user_id, full_name_enc, nik_enc, phone_enc, address_enc, economic_condition_enc, masked_name, anonymous_alias, asnaf_category, verification_status, verified_by, verified_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'verified', $10, CURRENT_TIMESTAMP)`,
    [
      mustahik1Id,
      encryptSensitive('Hasan Basri'),
      encryptSensitive('3201020000002081'),
      encryptSensitive('085600002081'),
      encryptSensitive('Kp. Harapan Demo RT 03/02, Bogor'),
      encryptSensitive(eco1),
      maskName('Hasan Basri'),
      'Mustahik #MH-2081',
      'miskin',
      adminUtamaId,
    ]
  );

  const eco2 = {
    monthlyIncome: 650000,
    dependents: 3,
    housingStatus: 'Menumpang rumah kerabat',
    employmentStatus: 'Penjahit rumahan (order tidak menentu)',
    notes: 'Tunggakan biaya pengobatan rawat jalan dan kebutuhan pokok.',
  };
  await pool.query(
    `INSERT INTO mustahik_profiles
      (user_id, full_name_enc, nik_enc, phone_enc, address_enc, economic_condition_enc, masked_name, anonymous_alias, asnaf_category, verification_status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending')`,
    [
      mustahik2Id,
      encryptSensitive('Aminah Kartika'),
      encryptSensitive('3201020000002082'),
      encryptSensitive('085700002082'),
      encryptSensitive('Gg. Damai Demo No. 4, Semarang'),
      encryptSensitive(eco2),
      maskName('Aminah Kartika'),
      'Mustahik #MH-2082',
      'fakir',
    ]
  );

  // 6. Seed Transactions across Zakat, Infak, Sedekah, Wakaf
  const txSeeds = [
    ['ZIS-2026-0001', muzakki1Id, catMap['ZKT-PENGHASILAN'].id, 'zakat', 2500000, 'Transfer Bank Syariah', 'verified', true, 'Zakat penghasilan bulan berjalan'],
    ['ZIS-2026-0002', muzakki1Id, catMap['INF-PENDIDIKAN'].id, 'infak', 1250000, 'QRIS Syariah', 'verified', true, 'Infak pendidikan yatim & dhuafa'],
    ['ZIS-2026-0003', muzakki2Id, catMap['ZKT-MAAL'].id, 'zakat', 7500000, 'Virtual Account BSI', 'verified', true, 'Zakat maal tahunan'],
    ['ZIS-2026-0004', muzakki2Id, catMap['SDK-PANGAN'].id, 'sedekah', 1500000, 'QRIS Syariah', 'verified', true, 'Sedekah paket sembako'],
    ['ZIS-2026-0005', muzakki1Id, catMap['WKF-PRODUKTIF'].id, 'wakaf', 5000000, 'Transfer Bank Syariah', 'verified', true, 'Wakaf modal usaha mikro'],
    ['ZIS-2026-0006', muzakki2Id, catMap['ZKT-FITRAH'].id, 'zakat', 450000, 'Dompet Digital', 'pending', true, 'Menunggu konfirmasi transfer'],
  ];

  for (const [receipt, uid, catId, ztype, amount, method, status, isAnon, notes] of txSeeds) {
    await pool.query(
      `INSERT INTO transactions
        (receipt_number, muzakki_user_id, category_id, ziswaf_type, amount, payment_method, payment_status, is_anonymous_public, notes_enc, verified_by, verified_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        receipt,
        uid,
        catId,
        ztype,
        amount,
        method,
        status,
        isAnon,
        encryptSensitive(notes),
        status === 'verified' ? adminUtamaId : null,
        status === 'verified' ? new Date() : null,
      ]
    );
  }

  // 7. Seed Assistance Applications
  const app1Res = await pool.query(
    `INSERT INTO assistance_applications
      (application_code, mustahik_user_id, category_id, requested_amount, urgency_level, purpose_summary, economic_snapshot_enc, status, review_notes, reviewed_by, reviewed_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'disbursed', $8, $9, CURRENT_TIMESTAMP) RETURNING id`,
    [
      'BANT-2026-0001',
      mustahik1Id,
      catMap['INF-PENDIDIKAN'].id,
      1800000,
      'tinggi',
      'Bantuan perlengkapan sekolah dan kebutuhan pangan keluarga',
      encryptSensitive(eco1),
      'Terverifikasi memenuhi kriteria asnaf miskin dan telah disalurkan.',
      adminUtamaId,
    ]
  );

  await pool.query(
    `INSERT INTO assistance_applications
      (application_code, mustahik_user_id, category_id, requested_amount, urgency_level, purpose_summary, economic_snapshot_enc, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      'BANT-2026-0002',
      mustahik2Id,
      catMap['SDK-PANGAN'].id,
      2200000,
      'darurat',
      'Dukungan biaya pengobatan rawat jalan & kebutuhan pokok',
      encryptSensitive(eco2),
      'submitted',
    ]
  );

  // 8. Seed Distribution
  await pool.query(
    `INSERT INTO distributions
      (distribution_code, application_id, mustahik_user_id, category_id, amount, disbursement_method, disbursement_status, disbursed_by, notes)
     VALUES ($1, $2, $3, $4, $5, $6, 'completed', $7, $8)`,
    [
      'DIST-2026-0001',
      app1Res.rows[0].id,
      mustahik1Id,
      catMap['INF-PENDIDIKAN'].id,
      1800000,
      'Transfer Rekening Syariah Mustahik',
      adminUtamaId,
      'Penyaluran tahap 1 selesai dengan bukti tanda terima internal.',
    ]
  );

  // 9. Seed Privacy Request
  await pool.query(
    `INSERT INTO privacy_requests (user_id, request_type, status, reason, processed_by, processed_at)
     VALUES ($1, 'export', 'completed', 'Verifikasi data pribadi yang tersimpan di platform', $2, CURRENT_TIMESTAMP)`,
    [muzakki1Id, adminUtamaId]
  );

  // 10. Seed initial Audit Logs
  const auditSeeds = [
    [adminUtamaId, 'admin', 'SYSTEM_SEED', 'system', 'init', false, 'Inisialisasi data demo AmanahPay dengan enkripsi AES-256-GCM'],
    [muzakki1Id, 'muzakki', 'CREATE_TRANSACTION', 'transactions', 'ZIS-2026-0001', false, 'Pembayaran Zakat Penghasilan sebesar Rp 2.500.000'],
    [adminUtamaId, 'admin', 'VERIFY_TRANSACTION', 'transactions', 'ZIS-2026-0001', false, 'Verifikasi pembayaran zakat ZIS-2026-0001'],
    [adminUtamaId, 'admin', 'VIEW_SENSITIVE_DATA', 'mustahik_profiles', String(mustahik1Id), true, 'Akses dekripsi data ekonomi untuk verifikasi pengajuan BANT-2026-0001'],
    [adminUtamaId, 'admin', 'CREATE_DISTRIBUTION', 'distributions', 'DIST-2026-0001', false, 'Penyaluran bantuan BANT-2026-0001 sebesar Rp 1.800.000'],
    [adminOpsId, 'admin', 'LOGIN_SUCCESS', 'users', String(adminOpsId), false, 'Login staf operasional (tanpa kewenangan akses data sensitif)'],
  ];

  for (const [actorId, actorRole, action, resType, resId, isSens, details] of auditSeeds) {
    await pool.query(
      `INSERT INTO audit_logs (actor_user_id, actor_role, action, resource_type, resource_id, is_sensitive_access, details, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, '127.0.0.1', 'AmanahPay-Seeder/1.0')`,
      [actorId, actorRole, action, resType, resId, isSens, details]
    );
  }

  return { seeded: true };
}

module.exports = { seedDatabase };
