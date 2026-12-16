const express = require('express');
const crypto = require('crypto');
const { getPool } = require('../config/db');
const { authenticateJWT } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { encryptSensitive, decryptSensitive } = require('../utils/crypto');
const { sanitizeText, isValidPositiveNumber } = require('../utils/validation');
const { recordAuditLog } = require('../utils/audit');

const router = express.Router();

// GET /api/transactions/categories (Daftar program ZISWAF aktif untuk form transaksi & pengajuan)
router.get('/categories', async (_req, res) => {
  try {
    const pool = getPool();
    const resCat = await pool.query(
      'SELECT id, code, name, ziswaf_type, description, is_active FROM zakat_categories WHERE is_active = TRUE ORDER BY id ASC'
    );
    return res.json({ categories: resCat.rows });
  } catch (err) {
    console.error('Categories error:', err);
    return res.status(500).json({ error: 'Gagal memuat kategori ZISWAF.' });
  }
});

// GET /api/transactions/categories/all (Manajemen program ZISWAF oleh Admin termasuk nonaktif)
router.get('/categories/all', authenticateJWT, requireRole('admin'), async (_req, res) => {
  try {
    const pool = getPool();
    const resCat = await pool.query(
      'SELECT id, code, name, ziswaf_type, description, is_active, created_at FROM zakat_categories ORDER BY id ASC'
    );
    return res.json({ categories: resCat.rows });
  } catch (err) {
    console.error('All categories error:', err);
    return res.status(500).json({ error: 'Gagal memuat seluruh program ZISWAF.' });
  }
});

// POST /api/transactions/categories (Admin menambah program/kategori ZISWAF baru)
router.post('/categories', authenticateJWT, requireRole('admin'), async (req, res) => {
  try {
    const rawCode = sanitizeText(req.body.code || '', 40).toUpperCase().replace(/[^A-Z0-9-]/g, '');
    const name = sanitizeText(req.body.name || '', 100);
    const ziswafType = String(req.body.ziswafType || '').trim().toLowerCase();
    const description = sanitizeText(req.body.description || '', 400);

    if (!['zakat', 'infak', 'sedekah', 'wakaf'].includes(ziswafType)) {
      return res.status(400).json({ error: 'Tipe ZISWAF harus salah satu dari zakat, infak, sedekah, atau wakaf.' });
    }
    if (name.length < 3 || description.length < 5) {
      return res.status(400).json({ error: 'Nama program dan deskripsi wajib diisi dengan lengkap.' });
    }

    const prefixMap = { zakat: 'ZKT', infak: 'INF', sedekah: 'SDK', wakaf: 'WKF' };
    const code = rawCode.length >= 3 ? rawCode : `${prefixMap[ziswafType]}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const pool = getPool();
    const dup = await pool.query('SELECT id FROM zakat_categories WHERE code = $1', [code]);
    if (dup.rowCount > 0) {
      return res.status(409).json({ error: `Kode program ${code} sudah terdaftar.` });
    }

    const inserted = await pool.query(
      `INSERT INTO zakat_categories (code, name, ziswaf_type, description, is_active)
       VALUES ($1, $2, $3, $4, TRUE)
       RETURNING id, code, name, ziswaf_type, description, is_active`,
      [code, name, ziswafType, description]
    );

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'CREATE_ZISWAF_CATEGORY',
      resourceType: 'zakat_categories',
      resourceId: code,
      isSensitiveAccess: false,
      details: `Admin menambahkan program ZISWAF baru: ${name} (${code})`,
      req,
    });

    return res.status(201).json({
      message: `Program "${name}" berhasil ditambahkan.`,
      category: inserted.rows[0],
    });
  } catch (err) {
    console.error('Create category error:', err);
    return res.status(500).json({ error: 'Gagal menambahkan program ZISWAF.' });
  }
});

// PATCH /api/transactions/categories/:id (Admin mengaktifkan/menonaktifkan atau memperbarui program ZISWAF)
router.patch('/categories/:id', authenticateJWT, requireRole('admin'), async (req, res) => {
  try {
    const catId = Number(req.params.id);
    if (!Number.isInteger(catId) || catId <= 0) {
      return res.status(400).json({ error: 'ID program tidak valid.' });
    }

    const pool = getPool();
    const existingRes = await pool.query('SELECT * FROM zakat_categories WHERE id = $1', [catId]);
    if (existingRes.rowCount === 0) {
      return res.status(404).json({ error: 'Program ZISWAF tidak ditemukan.' });
    }
    const current = existingRes.rows[0];

    const nextName = req.body.name !== undefined ? sanitizeText(req.body.name, 100) : current.name;
    const nextDesc =
      req.body.description !== undefined ? sanitizeText(req.body.description, 400) : current.description;
    const nextActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : Boolean(current.is_active);

    if (nextName.length < 3) {
      return res.status(400).json({ error: 'Nama program minimal 3 karakter.' });
    }

    await pool.query(
      'UPDATE zakat_categories SET name = $1, description = $2, is_active = $3 WHERE id = $4',
      [nextName, nextDesc, nextActive, catId]
    );

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'UPDATE_ZISWAF_CATEGORY',
      resourceType: 'zakat_categories',
      resourceId: current.code,
      isSensitiveAccess: false,
      details: `Memperbarui program ${current.code}: active=${nextActive}`,
      req,
    });

    return res.json({ message: `Program "${nextName}" berhasil diperbarui.` });
  } catch (err) {
    console.error('Update category error:', err);
    return res.status(500).json({ error: 'Gagal memperbarui program ZISWAF.' });
  }
});

// GET /api/transactions (Admin melihat semua dengan alias ter-masking; Muzakki hanya melihat miliknya)
router.get('/', authenticateJWT, requireRole('admin', 'muzakki'), async (req, res) => {
  try {
    const pool = getPool();
    const typeFilter = req.query.type ? String(req.query.type).toLowerCase() : null;
    const statusFilter = req.query.status ? String(req.query.status).toLowerCase() : null;
    const categoryIdFilter = req.query.categoryId ? Number(req.query.categoryId) : null;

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

    if (Number.isInteger(categoryIdFilter) && categoryIdFilter > 0) {
      params.push(categoryIdFilter);
      query += ` AND category_id = $${params.length}`;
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
        categoryId: row.category_id,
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

    const now = new Date();
    const insertRes = await pool.query(
      `INSERT INTO transactions
        (receipt_number, muzakki_user_id, category_id, ziswaf_type, amount, payment_method, payment_status, is_anonymous_public, notes_enc, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, $8, $9, $10)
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
        now,
        now,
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

    const now = new Date();
    await pool.query(
      `UPDATE transactions
       SET payment_status = $1, verified_by = $2, verified_at = $3, updated_at = $4
       WHERE id = $5`,
      [status, req.user.id, status === 'pending' ? null : now, now, txId]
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

    const statusLabelId = {
      pending: 'Menunggu Verifikasi',
      verified: 'Terverifikasi',
      rejected: 'Ditolak',
    };
    return res.json({
      message: `Status transaksi diperbarui menjadi ${statusLabelId[status] || status}.`,
    });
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
        issuedBy: 'AmanahPay – Platform ZISWAF Digital Amanah',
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
