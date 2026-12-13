const express = require('express');
const { getPool } = require('../config/db');
const { authenticateJWT } = require('../middleware/auth');
const { requireRole, requireSensitiveAccess } = require('../middleware/rbac');
const {
  encryptSensitive,
  decryptSensitive,
  decryptJsonSensitive,
  maskName,
  maskEmail,
  maskNik,
  maskPhone,
} = require('../utils/crypto');
const { sanitizeText, isValidNik } = require('../utils/validation');
const { recordAuditLog } = require('../utils/audit');

const router = express.Router();

// PUT /api/profiles/me (Update profil pribadi + enkripsi AES-256-GCM)
router.put('/me', authenticateJWT, async (req, res) => {
  try {
    const pool = getPool();
    const fullName = sanitizeText(req.body.fullName || '', 120);
    const nik = sanitizeText(req.body.nik || '', 20);
    const phone = sanitizeText(req.body.phone || '', 30);
    const address = sanitizeText(req.body.address || '', 250);

    if (nik && !isValidNik(nik)) {
      return res.status(400).json({ error: 'NIK harus 16 digit angka.' });
    }

    if (req.user.role === 'muzakki') {
      if (fullName.length < 2) {
        return res.status(400).json({ error: 'Nama lengkap wajib diisi.' });
      }
      const occupation = sanitizeText(req.body.occupation || '', 120);
      await pool.query(
        `UPDATE muzakki_profiles
         SET full_name_enc = $1, nik_enc = $2, phone_enc = $3, address_enc = $4,
             masked_name = $5, occupation = $6, updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $7`,
        [
          encryptSensitive(fullName),
          encryptSensitive(nik || null),
          encryptSensitive(phone || null),
          encryptSensitive(address || null),
          maskName(fullName),
          occupation,
          req.user.id,
        ]
      );
    } else if (req.user.role === 'mustahik') {
      if (fullName.length < 2) {
        return res.status(400).json({ error: 'Nama lengkap wajib diisi.' });
      }
      const asnafCategory = sanitizeText(req.body.asnafCategory || 'fakir_miskin', 40);
      const economicCondition = {
        monthlyIncome: Number(req.body.monthlyIncome || 0),
        dependents: Number(req.body.dependents || 1),
        housingStatus: sanitizeText(req.body.housingStatus || '', 120),
        employmentStatus: sanitizeText(req.body.employmentStatus || '', 120),
        notes: sanitizeText(req.body.economicNotes || '', 400),
      };

      await pool.query(
        `UPDATE mustahik_profiles
         SET full_name_enc = $1, nik_enc = $2, phone_enc = $3, address_enc = $4,
             economic_condition_enc = $5, masked_name = $6, asnaf_category = $7, updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $8`,
        [
          encryptSensitive(fullName),
          encryptSensitive(nik || null),
          encryptSensitive(phone || null),
          encryptSensitive(address || null),
          encryptSensitive(economicCondition),
          maskName(fullName),
          asnafCategory,
          req.user.id,
        ]
      );
    } else {
      const displayAlias = sanitizeText(req.body.displayAlias || req.user.displayAlias, 60);
      await pool.query(
        'UPDATE users SET display_alias = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [displayAlias, req.user.id]
      );
    }

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'UPDATE_OWN_PROFILE',
      resourceType: 'profiles',
      resourceId: req.user.id,
      isSensitiveAccess: false,
      details: 'Memperbarui profil pribadi dengan enkripsi ulang AES-256-GCM',
      req,
    });

    return res.json({ message: 'Profil pribadi berhasil disimpan dengan perlindungan enkripsi.' });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ error: 'Gagal memperbarui profil.' });
  }
});

// GET /api/profiles/directory (Admin: daftar muzakki & mustahik ter-masking, tidak ada plaintext sensitif)
router.get('/directory', authenticateJWT, requireRole('admin'), async (_req, res) => {
  try {
    const pool = getPool();
    const muzakkiRes = await pool.query(
      `SELECT mp.user_id, mp.masked_name, mp.anonymous_alias, mp.occupation, mp.verification_status,
              u.email, u.is_active, u.is_anonymized
       FROM muzakki_profiles mp
       JOIN users u ON u.id = mp.user_id
       ORDER BY mp.id DESC`
    );

    const mustahikRes = await pool.query(
      `SELECT mp.user_id, mp.masked_name, mp.anonymous_alias, mp.asnaf_category, mp.verification_status,
              u.email, u.is_active, u.is_anonymized
       FROM mustahik_profiles mp
       JOIN users u ON u.id = mp.user_id
       ORDER BY mp.id DESC`
    );

    return res.json({
      muzakki: muzakkiRes.rows.map((r) => ({
        userId: r.user_id,
        anonymousAlias: r.anonymous_alias,
        maskedName: r.masked_name,
        maskedEmail: maskEmail(r.email),
        occupation: r.occupation,
        verificationStatus: r.verification_status,
        isActive: r.is_active,
        isAnonymized: r.is_anonymized,
      })),
      mustahik: mustahikRes.rows.map((r) => ({
        userId: r.user_id,
        anonymousAlias: r.anonymous_alias,
        maskedName: r.masked_name,
        maskedEmail: maskEmail(r.email),
        asnafCategory: r.asnaf_category,
        verificationStatus: r.verification_status,
        isActive: r.is_active,
        isAnonymized: r.is_anonymized,
        economicStatusNotice: 'Terenkripsi AES-256-GCM (memerlukan otorisasi & audit log)',
      })),
    });
  } catch (err) {
    console.error('Directory error:', err);
    return res.status(500).json({ error: 'Gagal memuat direktori muzakki & mustahik.' });
  }
});

// GET /api/profiles/mustahik/:userId/sensitive (Admin berwenang -> dekripsi + audit log)
router.get(
  '/mustahik/:userId/sensitive',
  authenticateJWT,
  requireRole('admin'),
  requireSensitiveAccess,
  async (req, res) => {
    try {
      const targetUserId = Number(req.params.userId);
      const pool = getPool();
      const resData = await pool.query(
        `SELECT mp.*, u.email FROM mustahik_profiles mp JOIN users u ON u.id = mp.user_id WHERE mp.user_id = $1`,
        [targetUserId]
      );
      if (resData.rowCount === 0) {
        return res.status(404).json({ error: 'Profil mustahik tidak ditemukan.' });
      }
      const r = resData.rows[0];
      const nik = decryptSensitive(r.nik_enc);
      const phone = decryptSensitive(r.phone_enc);

      await recordAuditLog({
        actorUserId: req.user.id,
        actorRole: req.user.role,
        action: 'VIEW_SENSITIVE_DATA',
        resourceType: 'mustahik_profiles',
        resourceId: targetUserId,
        isSensitiveAccess: true,
        details: `Admin berwenang mengakses profil sensitif ${r.anonymous_alias}`,
        req,
      });

      return res.json({
        profile: {
          userId: r.user_id,
          anonymousAlias: r.anonymous_alias,
          email: r.email,
          fullName: decryptSensitive(r.full_name_enc),
          nik,
          nikMasked: maskNik(nik),
          phone,
          phoneMasked: maskPhone(phone),
          address: decryptSensitive(r.address_enc),
          economicCondition: decryptJsonSensitive(r.economic_condition_enc),
          asnafCategory: r.asnaf_category,
          verificationStatus: r.verification_status,
        },
      });
    } catch (err) {
      console.error('Mustahik sensitive error:', err);
      return res.status(500).json({ error: 'Gagal membaca profil sensitif mustahik.' });
    }
  }
);

// GET /api/profiles/muzakki/:userId/sensitive (Admin berwenang -> dekripsi + audit log)
router.get(
  '/muzakki/:userId/sensitive',
  authenticateJWT,
  requireRole('admin'),
  requireSensitiveAccess,
  async (req, res) => {
    try {
      const targetUserId = Number(req.params.userId);
      const pool = getPool();
      const resData = await pool.query(
        `SELECT mp.*, u.email FROM muzakki_profiles mp JOIN users u ON u.id = mp.user_id WHERE mp.user_id = $1`,
        [targetUserId]
      );
      if (resData.rowCount === 0) {
        return res.status(404).json({ error: 'Profil muzakki tidak ditemukan.' });
      }
      const r = resData.rows[0];

      await recordAuditLog({
        actorUserId: req.user.id,
        actorRole: req.user.role,
        action: 'VIEW_SENSITIVE_DATA',
        resourceType: 'muzakki_profiles',
        resourceId: targetUserId,
        isSensitiveAccess: true,
        details: `Admin berwenang mengakses profil sensitif ${r.anonymous_alias}`,
        req,
      });

      return res.json({
        profile: {
          userId: r.user_id,
          anonymousAlias: r.anonymous_alias,
          email: r.email,
          fullName: decryptSensitive(r.full_name_enc),
          nik: decryptSensitive(r.nik_enc),
          phone: decryptSensitive(r.phone_enc),
          address: decryptSensitive(r.address_enc),
          occupation: r.occupation,
          verificationStatus: r.verification_status,
        },
      });
    } catch (err) {
      console.error('Muzakki sensitive error:', err);
      return res.status(500).json({ error: 'Gagal membaca profil sensitif muzakki.' });
    }
  }
);

// PATCH /api/profiles/mustahik/:userId/verify (Admin verifikasi kelayakan mustahik)
router.patch('/mustahik/:userId/verify', authenticateJWT, requireRole('admin'), async (req, res) => {
  try {
    const targetUserId = Number(req.params.userId);
    const status = String(req.body.verificationStatus || '').toLowerCase();
    if (!['verified', 'pending', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status verifikasi tidak valid.' });
    }

    const pool = getPool();
    const now = new Date();
    const upd = await pool.query(
      `UPDATE mustahik_profiles
       SET verification_status = $1, verified_by = $2, verified_at = $3, updated_at = $4
       WHERE user_id = $5 RETURNING anonymous_alias`,
      [status, req.user.id, now, now, targetUserId]
    );
    if (upd.rowCount === 0) {
      return res.status(404).json({ error: 'Profil mustahik tidak ditemukan.' });
    }

    await recordAuditLog({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'VERIFY_MUSTAHIK_PROFILE',
      resourceType: 'mustahik_profiles',
      resourceId: targetUserId,
      isSensitiveAccess: false,
      details: `Verifikasi kelayakan ${upd.rows[0].anonymous_alias} -> ${status}`,
      req,
    });

    const statusLabelId = {
      pending: 'Menunggu Verifikasi',
      verified: 'Terverifikasi',
      rejected: 'Ditolak',
    };
    return res.json({
      message: `Status verifikasi mustahik diubah menjadi ${statusLabelId[status] || status}.`,
    });
  } catch (err) {
    console.error('Verify mustahik error:', err);
    return res.status(500).json({ error: 'Gagal memperbarui status verifikasi mustahik.' });
  }
});

module.exports = router;
