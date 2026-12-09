const express = require('express');
const crypto = require('crypto');
const { getPool } = require('../config/db');
const { authenticateJWT } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { encryptSensitive, decryptSensitive } = require('../utils/crypto');
const { sanitizeText, isValidPositiveNumber } = require('../utils/validation');
const { recordAuditLog } = require('../utils/audit');

const router = express.Router();

// GET /api/transactions/categories
router.get('/categories', async (_req, res) => {
  try {
    const pool = getPool();
    const resCat = await pool.query(
      'SELECT id, code, name, ziswaf_type, description FROM zakat_categories WHERE is_active = TRUE ORDER BY id ASC'
    );
    return res.json({ categories: resCat.rows });
  } catch (err) {
    console.error('Categories error:', err);
    return res.status(500).json({ error: 'Gagal memuat kategori ZISWAF.' });
  }
});

// GET /api/transactions (Admin melihat semua dengan alias ter-masking; Muzakki hanya melihat miliknya)
router.get('/', authenticateJWT, requireRole('admin', 'muzakki'), async (req, res) => {
  try {
    const pool = getPool();
    const typeFilter = req.query.type ? String(req.query.type).toLowerCase() : null;
    const statusFilter = req.query.status ? String(req.query.status).toLowerCase() : null;

    let query = `
      SELECT id, receipt_number, muzakki_user_id, category_id, ziswaf_type, amount,
             payment_method, payment_status, is_anonymous_public, notes_enc,
             created_at, verified_at
      FROM transactions
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'muzakki') {
      params.push(req.user.id);
      query += ` AND muzakki_user_id = $${params.length}`;
    }

    if (typeFilter && ['zakat', 'infak', 'sedekah', 'wakaf'].includes(typeFilter)) {
      params.push(typeFilter);
      query += ` AND ziswaf_type = $${params.length}`;
    }

    if (statusFilter && ['pending', 'verified', 'rejected'].includes(statusFilter)) {
      params.push(statusFilter);
      query += ` AND payment_status = $${params.length}`;
    }

    query += ' ORDER BY created_at DESC';

    const [result, catRes, usersRes, mpRes] = await Promise.all([
      pool.query(query, params),
      pool.query('SELECT id, code, name FROM zakat_categories'),
      pool.query('SELECT id, display_alias FROM users'),
      pool.query('SELECT user_id, masked_name, anonymous_alias FROM muzakki_profiles'),
    ]);

    const catMap = Object.fromEntries(catRes.rows.map((c) => [c.id, c]));
    const userMap = Object.fromEntries(usersRes.rows.map((u) => [u.id, u]));
    const mpMap = Object.fromEntries(mpRes.rows.map((m) => [m.user_id, m]));

    const transactions = result.rows.map((row) => {
      const cat = catMap[row.category_id] || {};
      const u = userMap[row.muzakki_user_id] || {};
      const mp = mpMap[row.muzakki_user_id] || {};
      return {
        id: row.id,
        receiptNumber: row.receipt_number,
        ziswafType: row.ziswaf_type,
        categoryCode: cat.code || '',
        categoryName: cat.name || '-',
        amount: Number(row.amount),
        paymentMethod: row.payment_method,
        paymentStatus: row.payment_status,
        isAnonymousPublic: Boolean(row.is_anonymous_public),
        notes: req.user.role === 'muzakki' ? decryptSensitive(row.notes_enc) : '[Catatan Terenkripsi]',
        donorDisplay:
          req.user.role === 'muzakki'
            ? 'Anda (Pribadi)'
            : `${mp.anonymous_alias || u.display_alias || 'Muzakki'} (${mp.masked_name || 'Anonim'})`,
        createdAt: row.created_at,
        verifiedAt: row.verified_at,
      };
    });

    return res.json({ transactions });
  } catch (err) {
    console.error('Get transactions error:', err);
    return res.status(500).json({ error: 'Gagal memuat daftar transaksi.' });
  }
});

// POST /api/transactions (Muzakki menunaikan ZISWAF)
router.post('/', authenticateJWT, requireRole('muzakki'), async (req, res) => {
  try {
    const categoryId = Number(req.body.categoryId);
    const amount = Number(req.body.amount);
    const paymentMethod = sanitizeText(req.body.paymentMethod || 'Transfer Bank Syariah', 50);
    const isAnonymousPublic = req.body.isAnonymousPublic !== false;
    const notes = sanitizeText(req.body.notes || '', 300);

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({ error: 'Kategori ZISWAF wajib dipilih.' });
    }
    if (!isValidPositiveNumber(amount) || amount < 10000) {
      return res.status(400).json({ error: 'Nominal minimal transaksi adalah Rp 10.000.' });
    }

    const pool = getPool();
    const catRes = await pool.query(
      'SELECT id, name, ziswaf_type FROM zakat_categories WHERE id = $1 AND is_active = TRUE',
      [categoryId]
    );
    if (catRes.rowCount === 0) {
      return res.status(404).json({ error: 'Kategori ZISWAF tidak ditemukan.' });
    }
    const category = catRes.rows[0];
    const receiptNumber = `ZIS-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const insertRes = await pool.query(
      `INSERT INTO transactions
        (receipt_number, muzakki_user_id, category_id, ziswaf_type, amount, payment_method, payment_status, is_anonymous_public, notes_enc)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, $8)
       RETURNING id, receipt_number, ziswaf_type, amount, payment_method, payment_status, created_at`,
      [
        receiptNumber,
        req.user.id,
        category.id,
        category.ziswaf_type,
        amount,
        paymentMethod,
        Boolean(isAnonymousPublic),
        encryptSensitive(notes || null),
      ]
    );

    const created = insertRes.rows[0];

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'CREATE_TRANSACTION',
      resourceType: 'transactions',
      resourceId: created.receipt_number,
      isSensitiveAccess: false,
      details: `Membuat transaksi ${category.name} (${created.receipt_number}) sebesar Rp ${amount}`,
      req,
    });

    return res.status(201).json({
      message: 'Transaksi ZISWAF berhasil dicatat dan menunggu verifikasi admin.',
      transaction: {
        id: created.id,
        receiptNumber: created.receipt_number,
        ziswafType: created.ziswaf_type,
        categoryName: category.name,
        amount: Number(created.amount),
        paymentMethod: created.payment_method,
        paymentStatus: created.payment_status,
        createdAt: created.created_at,
      },
    });
  } catch (err) {
    console.error('Create transaction error:', err);
    return res.status(500).json({ error: 'Gagal mencatat transaksi.' });
  }
});

// PATCH /api/transactions/:id/status (Admin verifikasi atau tolak pembayaran)
router.patch('/:id/status', authenticateJWT, requireRole('admin'), async (req, res) => {
  try {
    const txId = Number(req.params.id);
    const status = String(req.body.status || '').trim().toLowerCase();

    if (!Number.isInteger(txId) || !['verified', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ error: 'ID transaksi atau status tidak valid.' });
    }

    const pool = getPool();
    const existing = await pool.query('SELECT id, receipt_number FROM transactions WHERE id = $1', [txId]);
    if (existing.rowCount === 0) {
      return res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    }

    await pool.query(
      `UPDATE transactions
       SET payment_status = $1, verified_by = $2, verified_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [status, req.user.id, txId]
    );

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: status === 'verified' ? 'VERIFY_TRANSACTION' : 'UPDATE_TRANSACTION_STATUS',
      resourceType: 'transactions',
      resourceId: existing.rows[0].receipt_number,
      isSensitiveAccess: false,
      details: `Mengubah status transaksi ${existing.rows[0].receipt_number} menjadi ${status}`,
      req,
    });

    return res.json({ message: `Status transaksi diperbarui menjadi ${status}.` });
  } catch (err) {
    console.error('Update tx status error:', err);
    return res.status(500).json({ error: 'Gagal memperbarui status transaksi.' });
  }
});

// GET /api/transactions/:id/receipt (Unduh bukti pembayaran — hanya pemilik atau admin)
router.get('/:id/receipt', authenticateJWT, requireRole('admin', 'muzakki'), async (req, res) => {
  try {
    const txId = Number(req.params.id);
    if (!Number.isInteger(txId)) {
      return res.status(400).json({ error: 'ID transaksi tidak valid.' });
    }

    const pool = getPool();
    const result = await pool.query(
      `SELECT t.*, c.name AS category_name, c.code AS category_code,
              mp.full_name_enc, mp.anonymous_alias, mp.masked_name
       FROM transactions t
       JOIN zakat_categories c ON c.id = t.category_id
       LEFT JOIN muzakki_profiles mp ON mp.user_id = t.muzakki_user_id
       WHERE t.id = $1`,
      [txId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    }

    const row = result.rows[0];
    if (req.user.role === 'muzakki' && row.muzakki_user_id !== req.user.id) {
      return res.status(403).json({ error: 'Anda tidak berhak mengunduh bukti transaksi milik muzakki lain.' });
    }

    const isOwner = req.user.id === row.muzakki_user_id;
    const muzakkiName = isOwner
      ? decryptSensitive(row.full_name_enc)
      : row.masked_name || row.anonymous_alias;

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'DOWNLOAD_RECEIPT',
      resourceType: 'transactions',
      resourceId: row.receipt_number,
      isSensitiveAccess: false,
      details: `Mengunduh bukti transaksi ${row.receipt_number}`,
      req,
    });

    return res.json({
      receipt: {
        receiptNumber: row.receipt_number,
        issuedBy: 'AmanahZIS – Platform ZISWAF Digital Amanah',
        muzakkiAlias: row.anonymous_alias,
        muzakkiName,
        categoryCode: row.category_code,
        categoryName: row.category_name,
        ziswafType: row.ziswaf_type,
        amount: Number(row.amount),
        paymentMethod: row.payment_method,
        paymentStatus: row.payment_status,
        notes: isOwner ? decryptSensitive(row.notes_enc) : null,
        createdAt: row.created_at,
        verifiedAt: row.verified_at,
      },
    });
  } catch (err) {
    console.error('Receipt error:', err);
    return res.status(500).json({ error: 'Gagal menghasilkan bukti pembayaran.' });
  }
});

module.exports = router;
