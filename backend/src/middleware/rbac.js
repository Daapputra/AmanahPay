const { recordAuditLog } = require('../utils/audit');

function requireRole(...allowedRoles) {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Autentikasi diperlukan.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      await recordAuditLog({
        actorUserId: req.user.id,
        actorRole: req.user.role,
        action: 'ACCESS_DENIED_RBAC',
        resourceType: 'endpoint',
        resourceId: req.originalUrl,
        isSensitiveAccess: false,
        details: `Percobaan akses tanpa hak role ke ${req.method} ${req.originalUrl}`,
        req,
      });
      return res.status(403).json({
        error: 'Akses ditolak: Anda tidak memiliki hak akses (RBAC) untuk sumber daya ini.',
      });
    }
    return next();
  };
}

function requireSensitiveAccess(req, res, next) {
  if (!req.user || req.user.role !== 'admin' || !req.user.canViewSensitive) {
    recordAuditLog({
      actorUserId: req.user?.id || null,
      actorRole: req.user?.role || 'anonymous',
      action: 'SENSITIVE_ACCESS_DENIED',
      resourceType: 'sensitive_data',
      resourceId: req.originalUrl,
      isSensitiveAccess: true,
      details: 'Percobaan akses dekripsi data sensitif tanpa kewenangan can_view_sensitive (Prinsip Larangan Tajassus).',
      req,
    });
    return res.status(403).json({
      error:
        'Akses ditolak: Admin Anda tidak memiliki kewenangan melihat data sensitif (Larangan Tajassus / Prinsip Kebutuhan Minimum).',
    });
  }
  return next();
}

module.exports = { requireRole, requireSensitiveAccess };
