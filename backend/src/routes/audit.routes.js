const express = require('express');
const { getPool } = require('../config/db');
const { authenticateJWT } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

const router = express.Router();

// GET /api/audit-logs (Read-only, Admin only — tidak ada endpoint UPDATE atau DELETE untuk menjaga integritas audit)
router.get('/', authenticateJWT, requireRole('admin'), async (req, res) => {
  try {
    const pool = getPool();
    const roleFilter = req.query.actorRole ? String(req.query.actorRole).toLowerCase() : null;
    const sensitiveOnly = req.query.sensitiveOnly === 'true';
    const actionSearch = req.query.action ? String(req.query.action).trim().toUpperCase() : null;

    let query = `
      SELECT id, actor_user_id, actor_role, action, resource_type,
             resource_id, is_sensitive_access, details, ip_address, created_at
      FROM audit_logs
      WHERE 1=1
    `;
    const params = [];

    if (roleFilter && ['admin', 'muzakki', 'mustahik', 'anonymous'].includes(roleFilter)) {
      params.push(roleFilter);
      query += ` AND actor_role = $${params.length}`;
    }

    if (sensitiveOnly) {
      query += ' AND is_sensitive_access = TRUE';
    }

    if (actionSearch) {
      params.push(`%${actionSearch}%`);
      query += ` AND UPPER(action) LIKE $${params.length}`;
    }

    query += ' ORDER BY created_at DESC, id DESC LIMIT 200';

    const result = await pool.query(query, params);
    const usersRes = await pool.query('SELECT id, display_alias FROM users');
    const aliasMap = Object.fromEntries(usersRes.rows.map((u) => [u.id, u.display_alias]));

    const logs = result.rows.map((row) => ({
      ...row,
      actor_alias: row.actor_user_id ? aliasMap[row.actor_user_id] || null : null,
    }));

    return res.json({
      immutableNotice:
        'Catatan audit bersifat permanen (hanya-tambah) dan tidak dapat diubah atau dihapus oleh pengguna.',
      logs,
    });
  } catch (err) {
    console.error('Get audit logs error:', err);
    return res.status(500).json({ error: 'Gagal memuat audit log.' });
  }
});

module.exports = router;
