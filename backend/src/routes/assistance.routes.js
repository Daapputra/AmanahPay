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

// GET /api/assistance (Mustahik hanya melihat pengajuan miliknya; Admin melihat seluruh pengajuan dengan identitas ter-masking)
router.get('/', authenticateJWT, requireRole('admin', 'mustahik'), async (req, res) => {
  try {
    const pool = getPool();
    let query = `
      SELECT id, application_code, mustahik_user_id, category_id, requested_amount, urgency_level,
             purpose_summary, economic_snapshot_enc, supporting_doc_original_name,
             supporting_doc_path, status, review_notes, reviewed_at, created_at
      FROM assistance_applications
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'mustahik') {
      params.push(req.user.id);
      query += ` AND mustahik_user_id = $${params.length}`;
    }

    query += ' ORDER BY created_at DESC';

    const [result, catRes, mpRes] = await Promise.all([
      pool.query(query, params),
      pool.query('SELECT id, name, ziswaf_type FROM zakat_categories'),
      pool.query('SELECT user_id, masked_name, anonymous_alias, asnaf_category FROM mustahik_profiles'),
    ]);

    const catMap = Object.fromEntries(catRes.rows.map((c) => [c.id, c]));
    const mpMap = Object.fromEntries(mpRes.rows.map((m) => [m.user_id, m]));

    const applications = result.rows.map((row) => {
      const cat = catMap[row.category_id] || {};
      const mp = mpMap[row.mustahik_user_id] || {};
      return {
        id: row.id,
        applicationCode: row.application_code,
        mustahikUserId: row.mustahik_user_id,
        mustahikDisplay:
          req.user.role === 'mustahik'
            ? 'Anda (Pribadi)'
            : `${mp.anonymous_alias || 'Mustahik'} (${mp.masked_name || 'Terlindungi'})`,
        asnafCategory: mp.asnaf_category || '-',
        categoryName: cat.name || '-',
        ziswafType: cat.ziswaf_type || 'zakat',
        requestedAmount: Number(row.requested_amount),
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
      const categoryId = Number(req.body.categoryId);
      const requestedAmount = Number(req.body.requestedAmount);
      const urgencyLevel = String(req.body.urgencyLevel || 'normal').toLowerCase();
      const purposeSummary = sanitizeText(req.body.purposeSummary || '', 255);

      const monthlyIncome = Number(req.body.monthlyIncome || 0);
      const dependents = Number(req.body.dependents || 1);
      const housingStatus = sanitizeText(req.body.housingStatus || '', 120);
      const employmentStatus = sanitizeText(req.body.employmentStatus || '', 120);
      const economicNotes = sanitizeText(req.body.economicNotes || '', 500);

      if (!Number.isInteger(categoryId) || categoryId <= 0) {
        return res.status(400).json({ error: 'Kategori bantuan wajib dipilih.' });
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

      const pool = getPool();
      const catRes = await pool.query('SELECT id, name FROM zakat_categories WHERE id = $1', [categoryId]);
      if (catRes.rowCount === 0) {
        return res.status(404).json({ error: 'Kategori bantuan tidak ditemukan.' });
      }

      const economicSnapshot = {
        monthlyIncome: Number.isFinite(monthlyIncome) ? monthlyIncome : 0,
        dependents: Number.isFinite(dependents) ? dependents : 1,
        housingStatus: housingStatus || 'Tidak disebutkan',
        employmentStatus: employmentStatus || 'Tidak disebutkan',
        notes: economicNotes,
      };

      const appCode = `BANT-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const docPath = req.file ? req.file.filename : null;
      const docOriginalName = req.file ? sanitizeText(req.file.originalname, 200) : null;

      const insertRes = await pool.query(
        `INSERT INTO assistance_applications
          (application_code, mustahik_user_id, category_id, requested_amount, urgency_level, purpose_summary, economic_snapshot_enc, supporting_doc_path, supporting_doc_original_name, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'submitted')
         RETURNING id, application_code, status, created_at`,
        [
          appCode,
          req.user.id,
          categoryId,
          requestedAmount,
          urgencyLevel,
          purposeSummary,
          encryptSensitive(economicSnapshot),
          docPath,
          docOriginalName,
        ]
      );

      // Sinkronkan juga profil ekonomi terbaru ke mustahik_profiles (terenkripsi)
      await pool.query(
        `UPDATE mustahik_profiles SET economic_condition_enc = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2`,
        [encryptSensitive(economicSnapshot), req.user.id]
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

    await pool.query(
      `UPDATE assistance_applications
       SET status = $1, review_notes = $2, reviewed_by = $3, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4`,
      [status, reviewNotes, req.user.id, appId]
    );

    if (status === 'approved') {
      await pool.query(
        `UPDATE mustahik_profiles
         SET verification_status = 'verified', verified_by = $1, verified_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $2`,
        [req.user.id, appRes.rows[0].mustahik_user_id]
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

// POST /api/assistance/:id/distribute (Admin menyalurkan dana bantuan)
router.post('/:id/distribute', authenticateJWT, requireRole('admin'), async (req, res) => {
  try {
    const appId = Number(req.params.id);
    const amount = Number(req.body.amount);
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

    const distCode = `DIST-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const distRes = await pool.query(
      `INSERT INTO distributions
        (distribution_code, application_id, mustahik_user_id, category_id, amount, disbursement_method, disbursement_status, disbursed_by, notes)
       VALUES ($1, $2, $3, $4, $5, $6, 'completed', $7, $8)
       RETURNING id, distribution_code, amount, disbursement_status, disbursed_at`,
      [
        distCode,
        appRow.id,
        appRow.mustahik_user_id,
        appRow.category_id,
        amount,
        disbursementMethod,
        req.user.id,
        notes,
      ]
    );

    await pool.query(
      `UPDATE assistance_applications SET status = 'disbursed', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [appRow.id]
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
