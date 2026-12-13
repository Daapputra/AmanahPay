const { getPool } = require('../config/db');

async function recordAuditLog({
  actorUserId = null,
  actorRole = 'anonymous',
  action,
  resourceType,
  resourceId = null,
  isSensitiveAccess = false,
  details = '',
  req = null,
}) {
  try {
    const pool = getPool();
    const ip = req ? req.ip || req.headers['x-forwarded-for'] || 'unknown' : 'system';
    const userAgent = req ? String(req.headers['user-agent'] || '').slice(0, 250) : 'system';

    const now = new Date();
    await pool.query(
      `INSERT INTO audit_logs
        (actor_user_id, actor_role, action, resource_type, resource_id, is_sensitive_access, details, ip_address, user_agent, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        actorUserId,
        actorRole,
        action,
        resourceType,
        resourceId !== null && resourceId !== undefined ? String(resourceId) : null,
        Boolean(isSensitiveAccess),
        details,
        String(ip).slice(0, 64),
        userAgent,
        now,
      ]
    );
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}

module.exports = { recordAuditLog };
