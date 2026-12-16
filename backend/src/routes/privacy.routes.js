const express = require('express');
const { getPool } = require('../config/db');
const { authenticateJWT } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const {
  encryptSensitive,
  decryptSensitive,
  decryptJsonSensitive,
} = require('../utils/crypto');
const { sanitizeText } = require('../utils/validation');
const { recordAuditLog } = require('../utils/audit');

const router = express.Router();

async function collectPersonalSnapshot(pool, user) {
  const userRow = (
    await pool.query(
      'SELECT id, email, display_alias, is_active, is_anonymized, created_at FROM users WHERE id = $1',
      [user.id]
    )
  ).rows[0];

  let profile = null;
  let transactions = [];
  let applications = [];
  let distributions = [];

  const catRes = await pool.query('SELECT id, name FROM zakat_categories');
  const catMap = Object.fromEntries(catRes.rows.map((c) => [c.id, c.name]));

  if (user.role === 'muzakki') {
    const p = await pool.query('SELECT * FROM muzakki_profiles WHERE user_id = $1', [user.id]);
    if (p.rowCount > 0) {
      const r = p.rows[0];
      profile = {
        fullName: decryptSensitive(r.full_name_enc),
        nik: decryptSensitive(r.nik_enc),
        phone: decryptSensitive(r.phone_enc),
        address: decryptSensitive(r.address_enc),
        occupation: r.occupation,
        anonymousAlias: r.anonymous_alias,
        maskedName: r.masked_name,
      };
    }
    const tx = await pool.query(
      `SELECT receipt_number, category_id, ziswaf_type, amount, payment_method, payment_status, notes_enc, created_at
       FROM transactions
       WHERE muzakki_user_id = $1 ORDER BY created_at DESC`,
      [user.id]
    );
    transactions = tx.rows.map((t) => ({
      receiptNumber: t.receipt_number,
      categoryName: catMap[t.category_id] || '-',
      ziswafType: t.ziswaf_type,
      amount: Number(t.amount),
      paymentMethod: t.payment_method,
      paymentStatus: t.payment_status,
      notes: decryptSensitive(t.notes_enc),
      createdAt: t.created_at,
    }));
  } else if (user.role === 'mustahik') {
    const p = await pool.query('SELECT * FROM mustahik_profiles WHERE user_id = $1', [user.id]);
    if (p.rowCount > 0) {
      const r = p.rows[0];
      profile = {
        fullName: decryptSensitive(r.full_name_enc),
        nik: decryptSensitive(r.nik_enc),
        phone: decryptSensitive(r.phone_enc),
        address: decryptSensitive(r.address_enc),
        economicCondition: decryptJsonSensitive(r.economic_condition_enc),
        asnafCategory: r.asnaf_category,
        anonymousAlias: r.anonymous_alias,
        maskedName: r.masked_name,
      };
    }
    const apps = await pool.query(
      `SELECT application_code, category_id, requested_amount, urgency_level, purpose_summary, status, created_at
       FROM assistance_applications
       WHERE mustahik_user_id = $1 ORDER BY created_at DESC`,
      [user.id]
    );
    applications = apps.rows.map((a) => ({ ...a, category_name: catMap[a.category_id] || '-' }));

    const dist = await pool.query(
      `SELECT distribution_code, category_id, amount, disbursement_method, disbursement_status, disbursed_at
       FROM distributions
       WHERE mustahik_user_id = $1 ORDER BY disbursed_at DESC`,
      [user.id]
    );
    distributions = dist.rows.map((d) => ({ ...d, category_name: catMap[d.category_id] || '-' }));
  }

  return {
    account: userRow,
    role: user.role,
    profile,
    transactions,
    applications,
    distributions,
  };
}

// GET /api/privacy/overview
router.get('/overview', authenticateJWT, async (req, res) => {
  try {
    const pool = getPool();
    const snapshot = await collectPersonalSnapshot(pool, req.user);

    const requestsRes = await pool.query(
      'SELECT id, request_type, status, reason, processed_at, created_at FROM privacy_requests WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );

    const activityRes = await pool.query(
      `SELECT id, action, resource_type, resource_id, is_sensitive_access, details, ip_address, created_at
       FROM audit_logs
       WHERE actor_user_id = $1 OR (resource_type IN ('mustahik_profiles', 'muzakki_profiles') AND resource_id = $2)
       ORDER BY created_at DESC
       LIMIT 30`,
      [req.user.id, String(req.user.id)]
    );

    return res.json({
      storedData: snapshot,
      dataUsagePurposes: [
        {
          category: 'Identitas Pribadi (Nama, NIK, Alamat, Telepon)',
          encryption: 'AES-256-GCM (Terenkripsi at-rest di PostgreSQL)',
          purpose: 'Verifikasi amanah penyaluran dan penerbitan bukti resmi ZISWAF. Tidak pernah dipublikasikan.',
        },
        {
          category: 'Informasi Kondisi Ekonomi (Khusus Mustahik)',
          encryption: 'AES-256-GCM (Terenkripsi at-rest)',
          purpose: 'Penilaian kelayakan 8 asnaf secara tertutup hanya oleh Admin berwenang dengan Audit Log.',
        },
        {
          category: 'Kredensial Autentikasi',
          encryption: 'Hash satu arah bcrypt',
          purpose: 'Autentikasi login aman. Password asli tidak pernah disimpan atau dapat dibaca.',
        },
      ],
      privacyRequests: requestsRes.rows,
      accountActivity: activityRes.rows,
    });
  } catch (err) {
    console.error('Privacy overview error:', err);
    return res.status(500).json({ error: 'Gagal memuat Privacy Dashboard.' });
  }
});

// GET /api/privacy/export (Unduh seluruh data pribadi dalam format JSON portabel)
router.get('/export', authenticateJWT, async (req, res) => {
  try {
    const pool = getPool();
    const snapshot = await collectPersonalSnapshot(pool, req.user);

    await pool.query(
      `INSERT INTO privacy_requests (user_id, request_type, status, reason, processed_at)
       VALUES ($1, 'export', 'completed', 'Ekspor mandiri melalui Privacy Dashboard', CURRENT_TIMESTAMP)`,
      [req.user.id]
    );

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'EXPORT_PERSONAL_DATA',
      resourceType: 'privacy_requests',
      resourceId: req.user.id,
      isSensitiveAccess: true,
      details: 'Pengguna mengekspor salinan lengkap data pribadinya (hak portabilitas data)',
      req,
    });

    return res.json({
      exportedAt: new Date().toISOString(),
      platform: 'AmanahPay – Platform ZISWAF Berbasis Privasi',
      data: snapshot,
    });
  } catch (err) {
    console.error('Privacy export error:', err);
    return res.status(500).json({ error: 'Gagal mengekspor data pribadi.' });
  }
});

// POST /api/privacy/deletion-request (Ajukan penghapusan/anonimisasi data pribadi)
router.post('/deletion-request', authenticateJWT, requireRole('muzakki', 'mustahik'), async (req, res) => {
  try {
    const reason = sanitizeText(req.body.reason || '', 400);
    if (reason.length < 5) {
      return res.status(400).json({ error: 'Mohon sertakan alasan permohonan penghapusan data.' });
    }

    const pool = getPool();
    const existingPending = await pool.query(
      "SELECT id FROM privacy_requests WHERE user_id = $1 AND request_type = 'deletion' AND status = 'pending'",
      [req.user.id]
    );
    if (existingPending.rowCount > 0) {
      return res.status(409).json({ error: 'Anda sudah memiliki permohonan penghapusan data yang sedang diproses.' });
    }

    const inserted = await pool.query(
      `INSERT INTO privacy_requests (user_id, request_type, status, reason)
       VALUES ($1, 'deletion', 'pending', $2) RETURNING *`,
      [req.user.id, reason]
    );

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'REQUEST_DATA_DELETION',
      resourceType: 'privacy_requests',
      resourceId: inserted.rows[0].id,
      isSensitiveAccess: false,
      details: 'Pengguna mengajukan permohonan penghapusan/anonimisasi data pribadi.',
      req,
    });

    return res.status(201).json({
      message:
        'Permohonan penghapusan data diterima. Sesuai ketentuan akuntabilitas ZISWAF, PII akan dihapus/dianonimkan sambil menjaga integritas catatan agregat keuangan.',
      request: inserted.rows[0],
    });
  } catch (err) {
    console.error('Deletion request error:', err);
    return res.status(500).json({ error: 'Gagal mengajukan permohonan penghapusan data.' });
  }
});

// GET /api/privacy/requests (Admin melihat semua permohonan privasi pengguna)
router.get('/requests', authenticateJWT, requireRole('admin'), async (_req, res) => {
  try {
    const pool = getPool();
    const rows = await pool.query(
      `SELECT pr.id, pr.user_id, pr.request_type, pr.status, pr.reason, pr.processed_at, pr.created_at,
              u.display_alias, r.name AS user_role
       FROM privacy_requests pr
       JOIN users u ON u.id = pr.user_id
       JOIN roles r ON r.id = u.role_id
       ORDER BY pr.created_at DESC`
    );
    return res.json({ requests: rows.rows });
  } catch (err) {
    console.error('List privacy requests error:', err);
    return res.status(500).json({ error: 'Gagal memuat daftar permohonan privasi.' });
  }
});

// PATCH /api/privacy/requests/:id/process (Admin memproses penghapusan/anonimisasi PII)
router.patch('/requests/:id/process', authenticateJWT, requireRole('admin'), async (req, res) => {
  try {
    const reqId = Number(req.params.id);
    const decision = String(req.body.decision || '').toLowerCase();
    if (!Number.isInteger(reqId) || !['completed', 'rejected'].includes(decision)) {
      return res.status(400).json({ error: 'Keputusan tidak valid.' });
    }

    const pool = getPool();
    const prRes = await pool.query('SELECT * FROM privacy_requests WHERE id = $1', [reqId]);
    if (prRes.rowCount === 0) {
      return res.status(404).json({ error: 'Permohonan privasi tidak ditemukan.' });
    }
    const pr = prRes.rows[0];

    if (decision === 'completed' && pr.request_type === 'deletion') {
      const anonEmail = `deleted_${pr.user_id}_${Date.now()}@anonymized.amanahpay.local`;
      await pool.query(
        `UPDATE users SET email = $1, is_active = FALSE, is_anonymized = TRUE, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [anonEmail, pr.user_id]
      );
      await pool.query(
        `UPDATE muzakki_profiles
         SET full_name_enc = $1, nik_enc = NULL, phone_enc = NULL, address_enc = NULL, masked_name = 'Anonim (Dihapus)', updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $2`,
        [encryptSensitive('Data Dihapus'), pr.user_id]
      );
      await pool.query(
        `UPDATE mustahik_profiles
         SET full_name_enc = $1, nik_enc = NULL, phone_enc = NULL, address_enc = NULL, economic_condition_enc = $1, masked_name = 'Anonim (Dihapus)', updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $2`,
        [encryptSensitive('Data Dihapus'), pr.user_id]
      );
    }

    await pool.query(
      `UPDATE privacy_requests SET status = $1, processed_by = $2, processed_at = CURRENT_TIMESTAMP WHERE id = $3`,
      [decision, req.user.id, reqId]
    );

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'PROCESS_PRIVACY_REQUEST',
      resourceType: 'privacy_requests',
      resourceId: reqId,
      isSensitiveAccess: false,
      details: `Memproses permohonan privasi #${reqId} (${pr.request_type}) -> ${decision}`,
      req,
    });

    return res.json({ message: `Permohonan privasi berhasil diproses (${decision}).` });
  } catch (err) {
    console.error('Process privacy request error:', err);
    return res.status(500).json({ error: 'Gagal memproses permohonan privasi.' });
  }
});

module.exports = router;
