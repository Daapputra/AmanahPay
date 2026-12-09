const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { getPool } = require('../config/db');

async function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token autentikasi diperlukan.' });
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const pool = getPool();
    const result = await pool.query(
      `SELECT u.id, u.email, u.display_alias, u.can_view_sensitive, u.is_active, u.is_anonymized, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1`,
      [decoded.sub]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({ error: 'Pengguna tidak ditemukan.' });
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan oleh administrator.' });
    }

    req.user = {
      id: user.id,
      email: user.email,
      displayAlias: user.display_alias,
      role: user.role,
      canViewSensitive: Boolean(user.can_view_sensitive),
      isAnonymized: Boolean(user.is_anonymized),
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Token tidak valid atau telah kedaluwarsa.' });
  }
}

module.exports = { authenticateJWT };
