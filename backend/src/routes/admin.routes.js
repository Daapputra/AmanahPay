const express = require('express');
const { getPool } = require('../config/db');
const { authenticateJWT } = require('../middleware/auth');
const { requireRole, requireSensitiveAccess } = require('../middleware/rbac');
const { maskEmail } = require('../utils/crypto');
const { recordAuditLog } = require('../utils/audit');

const router = express.Router();

// GET /api/admin/users (Admin melihat daftar pengguna & status kewenangan)
router.get('/users', authenticateJWT, requireRole('admin'), async (_req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
      `SELECT u.id, u.email, u.display_alias, u.can_view_sensitive, u.is_active, u.is_anonymized, u.created_at, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       ORDER BY u.id ASC`
    );

    return res.json({
      users: result.rows.map((u) => ({
        id: u.id,
        maskedEmail: maskEmail(u.email),
        displayAlias: u.display_alias,
        role: u.role,
        canViewSensitive: Boolean(u.can_view_sensitive),
        isActive: Boolean(u.is_active),
        isAnonymized: Boolean(u.is_anonymized),
        createdAt: u.created_at,
      })),
    });
  } catch (err) {
    console.error('Admin users list error:', err);
    return res.status(500).json({ error: 'Gagal memuat daftar pengguna.' });
  }
});

// PATCH /api/admin/users/:id/access (Hanya Admin berwenang yang dapat mengubah hak akses sensitif / aktif)
router.patch(
  '/users/:id/access',
  authenticateJWT,
  requireRole('admin'),
  requireSensitiveAccess,
  async (req, res) => {
    try {
      const targetId = Number(req.params.id);
      if (!Number.isInteger(targetId)) {
        return res.status(400).json({ error: 'ID pengguna tidak valid.' });
      }
      if (targetId === req.user.id) {
        return res.status(400).json({ error: 'Tidak dapat mengubah status aktif atau mencabut kewenangan akun Anda sendiri.' });
      }

      const pool = getPool();
      const targetRes = await pool.query(
        `SELECT u.id, u.can_view_sensitive, u.is_active, r.name AS role
         FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = $1`,
        [targetId]
      );
      if (targetRes.rowCount === 0) {
        return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      }

      const target = targetRes.rows[0];
      const nextActive =
        typeof req.body.isActive === 'boolean' ? req.body.isActive : target.is_active;
      // Kewenangan can_view_sensitive hanya berlaku untuk role admin
      const nextSensitive =
        target.role === 'admin' && typeof req.body.canViewSensitive === 'boolean'
          ? req.body.canViewSensitive
          : target.can_view_sensitive;

      await pool.query(
        `UPDATE users SET is_active = $1, can_view_sensitive = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3`,
        [nextActive, nextSensitive, targetId]
      );

      await recordAuditLog({
        actorUserId: req.user.id,
        actorRole: req.user.role,
        action: 'UPDATE_USER_ACCESS',
        resourceType: 'users',
        resourceId: targetId,
        isSensitiveAccess: true,
        details: `Mengubah hak akses user #${targetId}: is_active=${nextActive}, can_view_sensitive=${nextSensitive}`,
        req,
      });

      return res.json({
        message: 'Hak akses pengguna berhasil diperbarui.',
        updated: { id: targetId, isActive: nextActive, canViewSensitive: nextSensitive },
      });
    } catch (err) {
      console.error('Update access error:', err);
      return res.status(500).json({ error: 'Gagal memperbarui hak akses pengguna.' });
    }
  }
);

module.exports = router;
