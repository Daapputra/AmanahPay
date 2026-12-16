const express = require('express');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const { getPool } = require('../config/db');
const { authenticateJWT } = require('../middleware/auth');
const { requireRole, requireSensitiveAccess } = require('../middleware/rbac');
const { upload, uploadDir } = require('../middleware/upload');
const {
  encryptSensitive,
  decryptSensitive,
  decryptJsonSensitive,
  maskNik,
  maskPhone,
} = require('../utils/crypto');
const { sanitizeText, isValidPositiveNumber } = require('../utils/validation');
const { recordAuditLog } = require('../utils/audit');

const router = express.Router();

// Daftar khusus 8 Program Penyaluran Bantuan untuk Mustahik (terpisah dari daftar setoran Muzakki)
const ASSISTANCE_PROGRAMS = [
  {
    code: 'BANT-PENDIDIKAN',
    name: 'Bantuan Biaya Pendidikan & Beasiswa',
    description: 'Dukungan SPP, seragam, buku, dan biaya pendidikan anak keluarga prasejahtera.',
    defaultZiswafType: 'infak',
    defaultCategoryCode: 'INF-PENDIDIKAN',
  },
  {
    code: 'BANT-PANGAN',
    name: 'Bantuan Pangan & Kebutuhan Pokok',
    description: 'Paket sembako dan pemenuhan kebutuhan pangan pokok rumah tangga dhuafa.',
    defaultZiswafType: 'sedekah',
    defaultCategoryCode: 'SDK-PANGAN',
  },
  {
    code: 'BANT-KESEHATAN',
    name: 'Bantuan Kesehatan & Pengobatan Darurat',
    description: 'Biaya rawat inap, obat-obatan, dan pengobatan darurat keluarga prasejahtera.',
    defaultZiswafType: 'infak',
    defaultCategoryCode: 'INF-KESEHATAN',
  },
  {
    code: 'BANT-UMKM',
    name: 'Bantuan Modal Usaha Mikro (UMKM)',
    description: 'Modal kerja dan peralatan usaha mikro untuk kemandirian ekonomi mustahik.',
    defaultZiswafType: 'wakaf',
    defaultCategoryCode: 'WKF-PRODUKTIF',
  },
  {
    code: 'BANT-GHARIMIN',
    name: 'Bantuan Pelunasan Utang Mendesak (Gharimin)',
    description: 'Bantuan pelunasan utang halal untuk kebutuhan dasar hidup yang mendesak.',
    defaultZiswafType: 'zakat',
    defaultCategoryCode: 'ZKT-MAAL',
  },
  {
    code: 'BANT-BENCANA',
    name: 'Bantuan Tanggap Bencana & Kemanusiaan',
    description: 'Logistik darurat, hunian sementara, dan pemulihan pascabencana.',
    defaultZiswafType: 'sedekah',
    defaultCategoryCode: 'SDK-BENCANA',
  },
  {
    code: 'BANT-IBNUSABIL',
    name: 'Bantuan Musafir / Ibnu Sabil',
    description: 'Bekal perjalanan bagi musafir yang kehabisan biaya dalam perjalanan yang halal.',
    defaultZiswafType: 'zakat',
    defaultCategoryCode: 'ZKT-PENGHASILAN',
  },
  {
    code: 'BANT-AIR',
    name: 'Bantuan Sarana Air Bersih & Sanitasi',
    description: 'Penyediaan akses air bersih, sumur, dan perbaikan sanitasi layak bagi keluarga.',
    defaultZiswafType: 'sedekah',
    defaultCategoryCode: 'SDK-AIR',
  },
];

async function resolveCategoryIdByFundingSource(pool, fundingSource, fallbackCategoryId = null) {
  const source = String(fundingSource || '').toLowerCase();
  if (['zakat', 'infak', 'sedekah', 'wakaf'].includes(source)) {
    const preferredCode = {
      zakat: 'ZKT-MAAL',
      infak: 'INF-UMUM',
      sedekah: 'SDK-PANGAN',
      wakaf: 'WKF-PRODUKTIF',
    }[source];

    const pref = await pool.query('SELECT id FROM zakat_categories WHERE code = $1', [preferredCode]);
    if (pref.rowCount > 0) return pref.rows[0].id;

    const byType = await pool.query(
      'SELECT id FROM zakat_categories WHERE ziswaf_type = $1 ORDER BY id ASC LIMIT 1',
      [source]
    );
    if (byType.rowCount > 0) return byType.rows[0].id;
  }
  return fallbackCategoryId;
}

async function getFundingBalances(pool) {
  const [txRes, distRes, catRes] = await Promise.all([
    pool.query('SELECT ziswaf_type, amount, payment_status FROM transactions'),
    pool.query('SELECT category_id, amount, disbursement_status FROM distributions'),
    pool.query('SELECT id, ziswaf_type FROM zakat_categories'),
  ]);

  const catTypeMap = Object.fromEntries(catRes.rows.map((c) => [c.id, c.ziswaf_type]));
  const balances = {
    zakat: { collected: 0, distributed: 0, available: 0 },
    infak: { collected: 0, distributed: 0, available: 0 },
    sedekah: { collected: 0, distributed: 0, available: 0 },
    wakaf: { collected: 0, distributed: 0, available: 0 },
  };

  for (const row of txRes.rows) {
    if (row.payment_status === 'verified' && balances[row.ziswaf_type]) {
      balances[row.ziswaf_type].collected += Number(row.amount || 0);
    }
  }

  for (const row of distRes.rows) {
    if (row.disbursement_status === 'completed') {
      const ztype = catTypeMap[row.category_id];
      if (ztype && balances[ztype]) {
        balances[ztype].distributed += Number(row.amount || 0);
      }
    }
  }

  for (const key of Object.keys(balances)) {
    const raw = balances[key].collected - balances[key].distributed;
    balances[key].rawBalance = raw;
    balances[key].available = Math.max(0, raw);
  }

  return balances;
}

// GET /api/assistance/fund-balances (Admin: sisa saldo real-time per sumber kas syariah)
router.get('/fund-balances', authenticateJWT, requireRole('admin'), async (_req, res) => {
  try {
    const pool = getPool();
    const balances = await getFundingBalances(pool);
    return res.json({
      updatedAt: new Date().toISOString(),
      balances,
    });
  } catch (err) {
    console.error('Fund balances error:', err);
    return res.status(500).json({ error: 'Gagal memuat sisa saldo sumber kas.' });
  }
});

// GET /api/assistance/programs (Daftar khusus 8 Program Penyaluran Bantuan untuk Mustahik)
router.get('/programs', async (_req, res) => {
  try {
    const pool = getPool();
    const catRes = await pool.query('SELECT id, code, ziswaf_type FROM zakat_categories');
    const codeToCat = Object.fromEntries(catRes.rows.map((c) => [c.code, c]));

    const programs = ASSISTANCE_PROGRAMS.map((prog) => {
      const cat = codeToCat[prog.defaultCategoryCode];
      return {
        ...prog,
        defaultCategoryId: cat ? cat.id : catRes.rows[0]?.id || 1,
      };
    });
    return res.json({ programs });
  } catch (err) {
    console.error('Get assistance programs error:', err);
    return res.status(500).json({ error: 'Gagal memuat daftar program bantuan.' });
  }
});

// GET /api/assistance (Mustahik hanya melihat pengajuan miliknya; Admin melihat seluruh pengajuan dengan identitas tersamar)
router.get('/', authenticateJWT, requireRole('admin', 'mustahik'), async (req, res) => {
  try {
    const pool = getPool();
    let query = `
      SELECT id, application_code, mustahik_user_id, category_id, requested_amount, urgency_level,
             purpose_summary, assistance_program, asnaf_category, economic_snapshot_enc,
             supporting_doc_original_name, supporting_doc_path, status, review_notes, reviewed_at, created_at
      FROM assistance_applications
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'mustahik') {
      params.push(req.user.id);
      query += ` AND mustahik_user_id = $${params.length}`;
    }

    query += ' ORDER BY created_at DESC';

    const [result, catRes, mpRes, distRes] = await Promise.all([
      pool.query(query, params),
      pool.query('SELECT id, name, ziswaf_type FROM zakat_categories'),
      pool.query('SELECT user_id, masked_name, anonymous_alias, asnaf_category FROM mustahik_profiles'),
      pool.query('SELECT application_id, amount, category_id, distribution_code, disbursement_status FROM distributions'),
    ]);

    const catMap = Object.fromEntries(catRes.rows.map((c) => [c.id, c]));
    const mpMap = Object.fromEntries(mpRes.rows.map((m) => [m.user_id, m]));
    const distByApp = {};
    for (const d of distRes.rows) {
      if (d.application_id && d.disbursement_status !== 'cancelled') {
        distByApp[d.application_id] = d;
      }
    }

    const applications = result.rows.map((row) => {
      const cat = catMap[row.category_id] || {};
      const mp = mpMap[row.mustahik_user_id] || {};
      const dist = distByApp[row.id] || null;
      const distCat = dist ? catMap[dist.category_id] || {} : null;
      return {
        id: row.id,
        applicationCode: row.application_code,
        mustahikUserId: row.mustahik_user_id,
        mustahikDisplay:
          req.user.role === 'mustahik'
            ? 'Anda (Pribadi)'
            : `${mp.anonymous_alias || 'Mustahik'} (${mp.masked_name || 'Terlindungi'})`,
        asnafCategory: row.asnaf_category || mp.asnaf_category || 'miskin',
        assistanceProgram: row.assistance_program || cat.name || '-',
        categoryName: row.assistance_program || cat.name || '-',
        ziswafType: distCat?.ziswaf_type || cat.ziswaf_type || 'zakat',
        fundingSourceType: distCat?.ziswaf_type || null,
        requestedAmount: Number(row.requested_amount),
        approvedAmount: dist ? Number(dist.amount) : null,
        distributionCode: dist ? dist.distribution_code : null,
        urgencyLevel: row.urgency_level,
        purposeSummary: row.purpose_summary,
        hasSupportingDoc: Boolean(row.supporting_doc_path),
        supportingDocName: row.supporting_doc_original_name,
        economicCondition:
          req.user.role === 'mustahik' ? decryptJsonSensitive(row.economic_snapshot_enc) : null,
        economicEncrypted: req.user.role === 'admin',
        status: row.status,
        reviewNotes: row.review_notes,
        reviewedAt: row.reviewed_at,
        createdAt: row.created_at,
      };
    });

    return res.json({ applications });
  } catch (err) {
    console.error('Get assistance error:', err);
    return res.status(500).json({ error: 'Gagal memuat daftar pengajuan bantuan.' });
  }
});

// POST /api/assistance (Mustahik mengajukan bantuan + upload dokumen pendukung)
router.post(
  '/',
  authenticateJWT,
  requireRole('mustahik'),
  (req, res, next) => {
    upload.single('supportingDoc')(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      return next();
    });
  },
  async (req, res) => {
    try {
      const programCode = sanitizeText(req.body.programCode || '', 40).toUpperCase();
      const matchedProgram = ASSISTANCE_PROGRAMS.find((p) => p.code === programCode) || null;
      const assistanceProgram =
        sanitizeText(req.body.assistanceProgram || '', 150) || matchedProgram?.name || null;

      let categoryId = Number(req.body.categoryId || 0);
      const requestedAmount = Number(req.body.requestedAmount);
      const urgencyLevel = String(req.body.urgencyLevel || 'normal').toLowerCase();
      const purposeSummary = sanitizeText(req.body.purposeSummary || '', 255);

      const monthlyIncome = Number(req.body.monthlyIncome || 0);
      const dependents = Number(req.body.dependents || 1);
      const housingStatus = sanitizeText(req.body.housingStatus || '', 120);
      const employmentStatus = sanitizeText(req.body.employmentStatus || '', 120);
      const economicNotes = sanitizeText(req.body.economicNotes || '', 500);
      const rawAsnaf = sanitizeText(req.body.asnafCategory || '', 40).toLowerCase();
      const allowedAsnaf = [
        'fakir',
        'miskin',
        'gharimin',
        'ibnu_sabil',
        'mualaf',
        'fisabilillah',
        'fakir_miskin',
        'non_asnaf',
      ];
      const asnafCategory = allowedAsnaf.includes(rawAsnaf) ? rawAsnaf : 'miskin';

      const pool = getPool();

      if ((!Number.isInteger(categoryId) || categoryId <= 0) && matchedProgram) {
        const catByCode = await pool.query('SELECT id FROM zakat_categories WHERE code = $1', [
          matchedProgram.defaultCategoryCode,
        ]);
        if (catByCode.rowCount > 0) {
          categoryId = catByCode.rows[0].id;
        }
      }

      if (!Number.isInteger(categoryId) || categoryId <= 0) {
        return res.status(400).json({ error: 'Program bantuan wajib dipilih.' });
      }
      if (!isValidPositiveNumber(requestedAmount) || requestedAmount < 50000) {
        return res.status(400).json({ error: 'Nominal pengajuan minimal Rp 50.000.' });
      }
      if (!['normal', 'tinggi', 'darurat'].includes(urgencyLevel)) {
        return res.status(400).json({ error: 'Tingkat urgensi tidak valid.' });
      }
      if (purposeSummary.length < 5) {
        return res.status(400).json({ error: 'Tujuan pengajuan bantuan wajib diisi.' });
      }

      const catRes = await pool.query('SELECT id, name FROM zakat_categories WHERE id = $1', [categoryId]);
      if (catRes.rowCount === 0) {
        return res.status(404).json({ error: 'Kategori bantuan tidak ditemukan.' });
      }
      const finalProgramName = assistanceProgram || catRes.rows[0].name;

      const economicSnapshot = {
        asnafCategory,
        assistanceProgram: finalProgramName,
        monthlyIncome: Number.isFinite(monthlyIncome) ? monthlyIncome : 0,
        dependents: Number.isFinite(dependents) ? dependents : 1,
        housingStatus: housingStatus || 'Tidak disebutkan',
        employmentStatus: employmentStatus || 'Tidak disebutkan',
        notes: economicNotes,
      };

      const appCode = `BANT-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const docPath = req.file ? req.file.filename : null;
      const docOriginalName = req.file ? sanitizeText(req.file.originalname, 200) : null;

      const now = new Date();
      const insertRes = await pool.query(
        `INSERT INTO assistance_applications
          (application_code, mustahik_user_id, category_id, requested_amount, urgency_level, purpose_summary, assistance_program, asnaf_category, economic_snapshot_enc, supporting_doc_path, supporting_doc_original_name, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'submitted', $12, $13)
         RETURNING id, application_code, assistance_program, asnaf_category, status, created_at`,
        [
          appCode,
          req.user.id,
          categoryId,
          requestedAmount,
          urgencyLevel,
          purposeSummary,
          finalProgramName,
          asnafCategory,
          encryptSensitive(economicSnapshot),
          docPath,
          docOriginalName,
          now,
          now,
        ]
      );

      // Sinkronkan juga profil ekonomi & kategori asnaf terbaru ke mustahik_profiles (terenkripsi)
      await pool.query(
        `UPDATE mustahik_profiles
         SET economic_condition_enc = $1, asnaf_category = $2, updated_at = $3
         WHERE user_id = $4`,
        [encryptSensitive(economicSnapshot), asnafCategory, now, req.user.id]
      );

      await recordAuditLog({
        actorUserId: req.user.id,
        actorRole: req.user.role,
        action: 'CREATE_ASSISTANCE_APPLICATION',
        resourceType: 'assistance_applications',
        resourceId: appCode,
        isSensitiveAccess: false,
        details: `Pengajuan bantuan ${appCode} dengan data ekonomi terenkripsi AES-256-GCM`,
        req,
      });

      return res.status(201).json({
        message: 'Pengajuan bantuan berhasil dikirim dan informasi ekonomi Anda telah dienkripsi.',
        application: insertRes.rows[0],
      });
    } catch (err) {
      console.error('Create assistance error:', err);
      return res.status(500).json({ error: 'Gagal mengirim pengajuan bantuan.' });
    }
  }
);

// GET /api/assistance/:id/sensitive (Admin dengan can_view_sensitive=true untuk melihat detail terenkripsi + wajib audit log)
router.get(
  '/:id/sensitive',
  authenticateJWT,
  requireRole('admin'),
  requireSensitiveAccess,
  async (req, res) => {
    try {
      const appId = Number(req.params.id);
      if (!Number.isInteger(appId)) {
        return res.status(400).json({ error: 'ID pengajuan tidak valid.' });
      }

      const pool = getPool();
      const result = await pool.query(
        `SELECT a.id, a.application_code, a.economic_snapshot_enc, a.mustahik_user_id,
                mp.full_name_enc, mp.nik_enc, mp.phone_enc, mp.address_enc, mp.asnaf_category, mp.anonymous_alias
         FROM assistance_applications a
         JOIN mustahik_profiles mp ON mp.user_id = a.mustahik_user_id
         WHERE a.id = $1`,
        [appId]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Pengajuan bantuan tidak ditemukan.' });
      }

      const row = result.rows[0];
      const fullName = decryptSensitive(row.full_name_enc);
      const nik = decryptSensitive(row.nik_enc);
      const phone = decryptSensitive(row.phone_enc);
      const address = decryptSensitive(row.address_enc);
      const economicCondition = decryptJsonSensitive(row.economic_snapshot_enc);

      await recordAuditLog({
        actorUserId: req.user.id,
        actorRole: req.user.role,
        action: 'VIEW_SENSITIVE_DATA',
        resourceType: 'assistance_applications',
        resourceId: row.application_code,
        isSensitiveAccess: true,
        details: `Admin berwenang mengakses dekripsi data ekonomi & identitas mustahik (${row.anonymous_alias}) untuk verifikasi ${row.application_code}`,
        req,
      });

      return res.json({
        sensitiveDetails: {
          applicationCode: row.application_code,
          anonymousAlias: row.anonymous_alias,
          asnafCategory: row.asnaf_category,
          fullName,
          nikMaskedInLog: maskNik(nik),
          nik,
          phoneMasked: maskPhone(phone),
          phone,
          address,
          economicCondition,
        },
      });
    } catch (err) {
      console.error('View sensitive assistance error:', err);
      return res.status(500).json({ error: 'Gagal mendekripsi data pengajuan.' });
    }
  }
);

// GET /api/assistance/:id/document (Unduh dokumen pendukung secara aman — hanya pemilik atau admin berwenang)
router.get('/:id/document', authenticateJWT, requireRole('admin', 'mustahik'), async (req, res) => {
  try {
    const appId = Number(req.params.id);
    if (!Number.isInteger(appId)) {
      return res.status(400).json({ error: 'ID pengajuan tidak valid.' });
    }

    const pool = getPool();
    const result = await pool.query(
      'SELECT id, application_code, mustahik_user_id, supporting_doc_path, supporting_doc_original_name FROM assistance_applications WHERE id = $1',
      [appId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Pengajuan tidak ditemukan.' });
    }

    const row = result.rows[0];
    if (req.user.role === 'mustahik' && row.mustahik_user_id !== req.user.id) {
      return res.status(403).json({ error: 'Akses dokumen ditolak.' });
    }
    if (req.user.role === 'admin' && !req.user.canViewSensitive) {
      return res.status(403).json({
        error: 'Admin tanpa kewenangan sensitif tidak diizinkan mengunduh dokumen pribadi mustahik.',
      });
    }
    if (!row.supporting_doc_path) {
      return res.status(404).json({ error: 'Tidak ada dokumen pendukung pada pengajuan ini.' });
    }

    const safeFilename = path.basename(row.supporting_doc_path);
    const absolutePath = path.join(uploadDir, safeFilename);
    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({ error: 'File dokumen tidak ditemukan di penyimpanan.' });
    }

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'VIEW_SUPPORTING_DOCUMENT',
      resourceType: 'assistance_applications',
      resourceId: row.application_code,
      isSensitiveAccess: req.user.role === 'admin',
      details: `Mengunduh dokumen pendukung untuk ${row.application_code}`,
      req,
    });

    return res.download(absolutePath, row.supporting_doc_original_name || safeFilename);
  } catch (err) {
    console.error('Document download error:', err);
    return res.status(500).json({ error: 'Gagal mengunduh dokumen.' });
  }
});

// PATCH /api/assistance/:id/review (Admin memverifikasi / menyetujui / menolak pengajuan)
router.patch('/:id/review', authenticateJWT, requireRole('admin'), async (req, res) => {
  try {
    const appId = Number(req.params.id);
    const status = String(req.body.status || '').trim().toLowerCase();
    const reviewNotes = sanitizeText(req.body.reviewNotes || '', 400);

    if (!Number.isInteger(appId) || !['under_review', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status review tidak valid.' });
    }

    const pool = getPool();
    const appRes = await pool.query(
      'SELECT id, application_code, mustahik_user_id FROM assistance_applications WHERE id = $1',
      [appId]
    );
    if (appRes.rowCount === 0) {
      return res.status(404).json({ error: 'Pengajuan bantuan tidak ditemukan.' });
    }

    const now = new Date();
    await pool.query(
      `UPDATE assistance_applications
       SET status = $1, review_notes = $2, reviewed_by = $3, reviewed_at = $4, updated_at = $5
       WHERE id = $6`,
      [status, reviewNotes, req.user.id, now, now, appId]
    );

    if (status === 'approved') {
      await pool.query(
        `UPDATE mustahik_profiles
         SET verification_status = 'verified', verified_by = $1, verified_at = $2, updated_at = $3
         WHERE user_id = $4`,
        [req.user.id, now, now, appRes.rows[0].mustahik_user_id]
      );
    }

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'REVIEW_ASSISTANCE_APPLICATION',
      resourceType: 'assistance_applications',
      resourceId: appRes.rows[0].application_code,
      isSensitiveAccess: false,
      details: `Review pengajuan ${appRes.rows[0].application_code} -> ${status}`,
      req,
    });

    const statusLabelId = {
      under_review: 'Sedang Ditinjau',
      approved: 'Disetujui',
      rejected: 'Ditolak',
    };
    return res.json({
      message: `Status pengajuan diperbarui menjadi ${statusLabelId[status] || status}.`,
    });
  } catch (err) {
    console.error('Review assistance error:', err);
    return res.status(500).json({ error: 'Gagal memproses review pengajuan.' });
  }
});

// POST /api/assistance/:id/decide (Admin: keputusan terpadu Setujui & Salurkan dengan pemilihan Sumber Kas Syariah, atau Tolak)
router.post('/:id/decide', authenticateJWT, requireRole('admin'), async (req, res) => {
  try {
    const appId = Number(req.params.id);
    const decision = String(req.body.decision || '').trim().toLowerCase();
    const fundingSource = String(req.body.fundingSource || '').trim().toLowerCase();
    const approvedAmount = Number(req.body.approvedAmount || 0);
    const disbursementMethod = sanitizeText(req.body.disbursementMethod || 'Transfer Rekening Syariah', 60);
    const reviewNotes = sanitizeText(req.body.reviewNotes || '', 400);

    if (!Number.isInteger(appId) || !['approve_disburse', 'reject'].includes(decision)) {
      return res.status(400).json({ error: 'ID pengajuan atau keputusan tidak valid.' });
    }

    const pool = getPool();
    const appRes = await pool.query(
      'SELECT id, application_code, mustahik_user_id, category_id, status FROM assistance_applications WHERE id = $1',
      [appId]
    );
    if (appRes.rowCount === 0) {
      return res.status(404).json({ error: 'Pengajuan bantuan tidak ditemukan.' });
    }
    const appRow = appRes.rows[0];
    if (['disbursed', 'rejected'].includes(appRow.status)) {
      return res.status(400).json({ error: 'Pengajuan ini sudah selesai diproses sebelumnya.' });
    }

    const now = new Date();

    if (decision === 'reject') {
      await pool.query(
        `UPDATE assistance_applications
         SET status = 'rejected', review_notes = $1, reviewed_by = $2, reviewed_at = $3, updated_at = $4
         WHERE id = $5`,
        [reviewNotes || 'Pengajuan belum memenuhi kriteria kelayakan saat ini.', req.user.id, now, now, appId]
      );

      await recordAuditLog({
        actorUserId: req.user.id,
        actorRole: req.user.role,
        action: 'REVIEW_ASSISTANCE_APPLICATION',
        resourceType: 'assistance_applications',
        resourceId: appRow.application_code,
        isSensitiveAccess: false,
        details: `Menolak pengajuan ${appRow.application_code}`,
        req,
      });

      return res.json({
        message: 'Pengajuan bantuan telah ditolak dan dicatat di Log Audit.',
        status: 'rejected',
        reviewedAt: now.toISOString(),
      });
    }

    // decision === 'approve_disburse'
    if (!['zakat', 'infak', 'sedekah', 'wakaf'].includes(fundingSource)) {
      return res.status(400).json({ error: 'Sumber dana kas syariah wajib dipilih (zakat, infak, sedekah, atau wakaf).' });
    }
    if (!isValidPositiveNumber(approvedAmount) || approvedAmount < 10000) {
      return res.status(400).json({ error: 'Nominal yang diajukan minimal Rp 10.000.' });
    }

    // Validasi kecukupan saldo sumber kas secara real-time di backend agar kas tidak minus
    const balances = await getFundingBalances(pool);
    const availableBalance = balances[fundingSource]?.available ?? 0;
    if (availableBalance <= 0 || approvedAmount > availableBalance) {
      return res.status(400).json({
        error: 'Saldo kas tidak mencukupi untuk nominal penyaluran ini.',
        availableBalance,
      });
    }

    const resolvedCatId = await resolveCategoryIdByFundingSource(pool, fundingSource, appRow.category_id);
    const distCode = `DIST-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const distRes = await pool.query(
      `INSERT INTO distributions
        (distribution_code, application_id, mustahik_user_id, category_id, amount, disbursement_method, disbursement_status, disbursed_by, disbursed_at, notes, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'completed', $7, $8, $9, $10)
       RETURNING id, distribution_code, amount, disbursement_status, disbursed_at`,
      [
        distCode,
        appRow.id,
        appRow.mustahik_user_id,
        resolvedCatId,
        approvedAmount,
        disbursementMethod,
        req.user.id,
        now,
        reviewNotes || `Penyaluran dari Dana ${fundingSource.toUpperCase()} untuk ${appRow.application_code}`,
        now,
      ]
    );

    await pool.query(
      `UPDATE assistance_applications
       SET status = 'disbursed', review_notes = $1, reviewed_by = $2, reviewed_at = $3, updated_at = $4
       WHERE id = $5`,
      [
        reviewNotes || `Disetujui dan disalurkan dari Sumber Kas ${fundingSource.toUpperCase()}.`,
        req.user.id,
        now,
        now,
        appRow.id,
      ]
    );

    await pool.query(
      `UPDATE mustahik_profiles
       SET verification_status = 'verified', verified_by = $1, verified_at = $2, updated_at = $3
       WHERE user_id = $4`,
      [req.user.id, now, now, appRow.mustahik_user_id]
    );

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'CREATE_DISTRIBUTION',
      resourceType: 'distributions',
      resourceId: distCode,
      isSensitiveAccess: false,
      details: `Setujui & salurkan ${distCode} (${appRow.application_code}) dari kas ${fundingSource.toUpperCase()} sebesar Rp ${approvedAmount}`,
      req,
    });

    return res.status(201).json({
      message: `Pengajuan disetujui dan disalurkan melalui Dana ${fundingSource.toUpperCase()}.`,
      status: 'disbursed',
      fundingSource,
      distribution: distRes.rows[0],
    });
  } catch (err) {
    console.error('Decide assistance error:', err);
    return res.status(500).json({ error: 'Gagal memproses keputusan pengajuan bantuan.' });
  }
});

// POST /api/assistance/:id/distribute (Admin menyalurkan dana bantuan)
router.post('/:id/distribute', authenticateJWT, requireRole('admin'), async (req, res) => {
  try {
    const appId = Number(req.params.id);
    const amount = Number(req.body.amount);
    const fundingSource = String(req.body.fundingSource || '').trim().toLowerCase();
    const disbursementMethod = sanitizeText(req.body.disbursementMethod || 'Transfer Rekening Syariah', 60);
    const notes = sanitizeText(req.body.notes || '', 300);

    if (!Number.isInteger(appId) || !isValidPositiveNumber(amount)) {
      return res.status(400).json({ error: 'ID pengajuan atau nominal penyaluran tidak valid.' });
    }

    const pool = getPool();
    const appRes = await pool.query(
      'SELECT id, application_code, mustahik_user_id, category_id, status FROM assistance_applications WHERE id = $1',
      [appId]
    );
    if (appRes.rowCount === 0) {
      return res.status(404).json({ error: 'Pengajuan tidak ditemukan.' });
    }
    const appRow = appRes.rows[0];
    if (!['approved', 'under_review'].includes(appRow.status)) {
      return res.status(400).json({ error: 'Pengajuan harus berstatus approved atau under_review sebelum disalurkan.' });
    }

    const resolvedCatId = await resolveCategoryIdByFundingSource(pool, fundingSource, appRow.category_id);
    const catTypeRes = await pool.query('SELECT ziswaf_type FROM zakat_categories WHERE id = $1', [resolvedCatId]);
    const resolvedType = catTypeRes.rows[0]?.ziswaf_type || fundingSource || 'zakat';

    const balances = await getFundingBalances(pool);
    const availableBalance = balances[resolvedType]?.available ?? 0;
    if (availableBalance <= 0 || amount > availableBalance) {
      return res.status(400).json({
        error: 'Saldo kas tidak mencukupi untuk nominal penyaluran ini.',
        availableBalance,
      });
    }

    const now = new Date();
    const distCode = `DIST-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const distRes = await pool.query(
      `INSERT INTO distributions
        (distribution_code, application_id, mustahik_user_id, category_id, amount, disbursement_method, disbursement_status, disbursed_by, disbursed_at, notes, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'completed', $7, $8, $9, $10)
       RETURNING id, distribution_code, amount, disbursement_status, disbursed_at`,
      [
        distCode,
        appRow.id,
        appRow.mustahik_user_id,
        resolvedCatId,
        amount,
        disbursementMethod,
        req.user.id,
        now,
        notes,
        now,
      ]
    );

    await pool.query(
      `UPDATE assistance_applications SET status = 'disbursed', updated_at = $1 WHERE id = $2`,
      [now, appRow.id]
    );

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'CREATE_DISTRIBUTION',
      resourceType: 'distributions',
      resourceId: distCode,
      isSensitiveAccess: false,
      details: `Penyaluran dana ${distCode} untuk ${appRow.application_code} sebesar Rp ${amount}`,
      req,
    });

    return res.status(201).json({
      message: 'Penyaluran bantuan berhasil dicatat.',
      distribution: distRes.rows[0],
    });
  } catch (err) {
    console.error('Distribute error:', err);
    return res.status(500).json({ error: 'Gagal mencatat penyaluran bantuan.' });
  }
});

// GET /api/assistance/distributions/list (Riwayat penyaluran dana)
router.get('/distributions/list', authenticateJWT, requireRole('admin', 'mustahik'), async (req, res) => {
  try {
    const pool = getPool();
    let query = `
      SELECT id, distribution_code, application_id, mustahik_user_id, category_id, amount,
             disbursement_method, disbursement_status, disbursed_at, notes
      FROM distributions
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'mustahik') {
      params.push(req.user.id);
      query += ` AND mustahik_user_id = $${params.length}`;
    }

    query += ' ORDER BY disbursed_at DESC';
    const [result, catRes, appRes, mpRes] = await Promise.all([
      pool.query(query, params),
      pool.query('SELECT id, name, ziswaf_type FROM zakat_categories'),
      pool.query('SELECT id, application_code FROM assistance_applications'),
      pool.query('SELECT user_id, anonymous_alias, masked_name FROM mustahik_profiles'),
    ]);

    const catMap = Object.fromEntries(catRes.rows.map((c) => [c.id, c]));
    const appMap = Object.fromEntries(appRes.rows.map((a) => [a.id, a]));
    const mpMap = Object.fromEntries(mpRes.rows.map((m) => [m.user_id, m]));

    const distributions = result.rows.map((row) => {
      const cat = catMap[row.category_id] || {};
      const app = appMap[row.application_id] || {};
      const mp = mpMap[row.mustahik_user_id] || {};
      return {
        id: row.id,
        distributionCode: row.distribution_code,
        applicationCode: app.application_code || null,
        mustahikDisplay:
          req.user.role === 'mustahik'
            ? 'Anda (Pribadi)'
            : `${mp.anonymous_alias || 'Mustahik'} (${mp.masked_name || 'Anonim'})`,
        categoryName: cat.name || '-',
        ziswafType: cat.ziswaf_type || 'zakat',
        amount: Number(row.amount),
        disbursementMethod: row.disbursement_method,
        disbursementStatus: row.disbursement_status,
        disbursedAt: row.disbursed_at,
        notes: row.notes,
      };
    });

    return res.json({ distributions });
  } catch (err) {
    console.error('List distributions error:', err);
    return res.status(500).json({ error: 'Gagal memuat riwayat penyaluran.' });
  }
});

module.exports = router;
