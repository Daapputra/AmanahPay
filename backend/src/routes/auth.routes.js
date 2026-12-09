const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { getPool } = require('../config/db');
const { authenticateJWT } = require('../middleware/auth');
const {
  encryptSensitive,
  decryptSensitive,
  decryptJsonSensitive,
  maskName,
  generateAlias,
} = require('../utils/crypto');
const {
  sanitizeText,
  isValidEmail,
  isStrongPassword,
  isValidNik,
} = require('../utils/validation');
const { recordAuditLog } = require('../utils/audit');

const router = express.Router();

// POST /api/auth/register (hanya muzakki & mustahik; admin tidak bisa daftar mandiri)
router.post('/register', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const roleName = String(req.body.role || '').trim().toLowerCase();
    const fullName = sanitizeText(req.body.fullName, 120);
    const nik = sanitizeText(req.body.nik || '', 20);
    const phone = sanitizeText(req.body.phone || '', 30);
    const address = sanitizeText(req.body.address || '', 250);

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Format email tidak valid.' });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({ error: 'Password minimal 8 karakter.' });
    }
    if (!['muzakki', 'mustahik'].includes(roleName)) {
      return res.status(400).json({ error: 'Role registrasi hanya diizinkan untuk muzakki atau mustahik.' });
    }
    if (fullName.length < 2) {
      return res.status(400).json({ error: 'Nama lengkap wajib diisi (minimal 2 karakter).' });
    }
    if (nik && !isValidNik(nik)) {
      return res.status(400).json({ error: 'NIK harus terdiri dari 16 digit angka.' });
    }

    const pool = getPool();
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rowCount > 0) {
      return res.status(409).json({ error: 'Email sudah terdaftar di sistem.' });
    }

    const roleRes = await pool.query('SELECT id FROM roles WHERE name = $1', [roleName]);
    if (roleRes.rowCount === 0) {
      return res.status(500).json({ error: 'Konfigurasi role belum tersedia.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const prefix = roleName === 'muzakki' ? 'MZ' : 'MH';
    const alias = generateAlias(prefix);

    const userRes = await pool.query(
      `INSERT INTO users (role_id, email, password_hash, display_alias, can_view_sensitive, is_active)
       VALUES ($1, $2, $3, $4, FALSE, TRUE) RETURNING id, email, display_alias`,
      [roleRes.rows[0].id, email, passwordHash, alias]
    );
    const newUser = userRes.rows[0];
    const masked = maskName(fullName);

    if (roleName === 'muzakki') {
      const occupation = sanitizeText(req.body.occupation || 'Muzakki', 100);
      await pool.query(
        `INSERT INTO muzakki_profiles
          (user_id, full_name_enc, nik_enc, phone_enc, address_enc, masked_name, anonymous_alias, occupation, verification_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'verified')`,
        [
          newUser.id,
          encryptSensitive(fullName),
          encryptSensitive(nik || null),
          encryptSensitive(phone || null),
          encryptSensitive(address || null),
          masked,
          `Muzakki #${alias}`,
          occupation,
        ]
      );
    } else {
      const asnafCategory = sanitizeText(req.body.asnafCategory || 'fakir_miskin', 40);
      const economicInfo = {
        monthlyIncome: Number(req.body.monthlyIncome || 0),
        dependents: Number(req.body.dependents || 1),
        housingStatus: sanitizeText(req.body.housingStatus || 'Belum diisi', 120),
        employmentStatus: sanitizeText(req.body.employmentStatus || 'Belum diisi', 120),
        notes: sanitizeText(req.body.economicNotes || '', 400),
      };
      await pool.query(
        `INSERT INTO mustahik_profiles
          (user_id, full_name_enc, nik_enc, phone_enc, address_enc, economic_condition_enc, masked_name, anonymous_alias, asnaf_category, verification_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending')`,
        [
          newUser.id,
          encryptSensitive(fullName),
          encryptSensitive(nik || null),
          encryptSensitive(phone || null),
          encryptSensitive(address || null),
          encryptSensitive(economicInfo),
          masked,
          `Mustahik #${alias}`,
          asnafCategory,
        ]
      );
    }

    await recordAuditLog({
      actorUserId: newUser.id,
      actorRole: roleName,
      action: 'REGISTER_USER',
      resourceType: 'users',
      resourceId: newUser.id,
      isSensitiveAccess: false,
      details: `Registrasi akun baru sebagai ${roleName} dengan enkripsi AES-256-GCM`,
      req,
    });

    const token = jwt.sign(
      { sub: newUser.id, role: roleName, alias: newUser.display_alias },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );

    return res.status(201).json({
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        role: roleName,
        displayAlias: newUser.display_alias,
        canViewSensitive: false,
        fullName,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan saat registrasi.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Email dan password wajib diisi.' });
    }

    const pool = getPool();
    const result = await pool.query(
      `SELECT u.id, u.email, u.password_hash, u.display_alias, u.can_view_sensitive, u.is_active, u.is_anonymized, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.email = $1`,
      [email]
    );

    if (result.rowCount === 0) {
      await recordAuditLog({
        actorRole: 'anonymous',
        action: 'LOGIN_FAILED',
        resourceType: 'users',
        details: 'Percobaan login gagal (email tidak ditemukan).',
        req,
      });
      return res.status(401).json({ error: 'Email atau password salah.' });
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return res.status(403).json({ error: 'Akun dinonaktifkan atau telah dianonimkan.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      await recordAuditLog({
        actorUserId: user.id,
        actorRole: user.role,
        action: 'LOGIN_FAILED',
        resourceType: 'users',
        resourceId: user.id,
        details: 'Percobaan login gagal (password tidak cocok).',
        req,
      });
      return res.status(401).json({ error: 'Email atau password salah.' });
    }

    let fullName = user.display_alias;
    if (user.role === 'muzakki') {
      const p = await pool.query('SELECT full_name_enc FROM muzakki_profiles WHERE user_id = $1', [user.id]);
      if (p.rowCount > 0) fullName = decryptSensitive(p.rows[0].full_name_enc) || user.display_alias;
    } else if (user.role === 'mustahik') {
      const p = await pool.query('SELECT full_name_enc FROM mustahik_profiles WHERE user_id = $1', [user.id]);
      if (p.rowCount > 0) fullName = decryptSensitive(p.rows[0].full_name_enc) || user.display_alias;
    } else if (user.role === 'admin') {
      fullName = user.can_view_sensitive ? 'Admin Amanah Utama' : 'Admin Operasional';
    }

    await recordAuditLog({
      actorUserId: user.id,
      actorRole: user.role,
      action: 'LOGIN_SUCCESS',
      resourceType: 'users',
      resourceId: user.id,
      details: `Login berhasil (${user.role})`,
      req,
    });

    const token = jwt.sign(
      { sub: user.id, role: user.role, alias: user.display_alias },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        displayAlias: user.display_alias,
        canViewSensitive: Boolean(user.can_view_sensitive),
        fullName,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan saat login.' });
  }
});

// GET /api/auth/me
router.get('/me', authenticateJWT, async (req, res) => {
  try {
    const pool = getPool();
    let profile = null;

    if (req.user.role === 'muzakki') {
      const p = await pool.query('SELECT * FROM muzakki_profiles WHERE user_id = $1', [req.user.id]);
      if (p.rowCount > 0) {
        const row = p.rows[0];
        profile = {
          fullName: decryptSensitive(row.full_name_enc),
          nik: decryptSensitive(row.nik_enc),
          phone: decryptSensitive(row.phone_enc),
          address: decryptSensitive(row.address_enc),
          occupation: row.occupation,
          anonymousAlias: row.anonymous_alias,
          verificationStatus: row.verification_status,
        };
      }
    } else if (req.user.role === 'mustahik') {
      const p = await pool.query('SELECT * FROM mustahik_profiles WHERE user_id = $1', [req.user.id]);
      if (p.rowCount > 0) {
        const row = p.rows[0];
        profile = {
          fullName: decryptSensitive(row.full_name_enc),
          nik: decryptSensitive(row.nik_enc),
          phone: decryptSensitive(row.phone_enc),
          address: decryptSensitive(row.address_enc),
          economicCondition: decryptJsonSensitive(row.economic_condition_enc),
          asnafCategory: row.asnaf_category,
          anonymousAlias: row.anonymous_alias,
          verificationStatus: row.verification_status,
        };
      }
    }

    return res.json({
      user: req.user,
      profile,
    });
  } catch (err) {
    console.error('Me error:', err);
    return res.status(500).json({ error: 'Gagal memuat profil pengguna.' });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', authenticateJWT, async (req, res) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');

    if (!currentPassword || !isStrongPassword(newPassword)) {
      return res.status(400).json({ error: 'Password lama wajib diisi dan password baru minimal 8 karakter.' });
    }

    const pool = getPool();
    const userRes = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const valid = await bcrypt.compare(currentPassword, userRes.rows[0].password_hash);
    if (!valid) {
      return res.status(400).json({ error: 'Password saat ini tidak sesuai.' });
    }

    const nextHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [
      nextHash,
      req.user.id,
    ]);

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'CHANGE_PASSWORD',
      resourceType: 'users',
      resourceId: req.user.id,
      details: 'Pengguna memperbarui password akun.',
      req,
    });

    return res.json({ message: 'Password berhasil diperbarui.' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ error: 'Gagal memperbarui password.' });
  }
});

module.exports = router;
