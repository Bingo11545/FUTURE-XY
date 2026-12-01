import { createHash } from 'node:crypto';
import { AuditLogModel } from '../models/AuditLog.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Hash chain over the audit trail. Each entry commits to the previous one, so
 * silently editing or deleting a record breaks the chain and `verifyAuditChain`
 * reports exactly where. This is tamper-evident, not tamper-proof: an attacker
 * with database access could rewrite the whole chain, which is why backups and
 * off-server copies matter (see SECURITY.md).
 */
export function auditHash({ prevHash = '', action, actorEmail, path, status, createdAt, meta }) {
  return createHash('sha256')
    .update(
      [
        prevHash,
        action,
        actorEmail,
        path,
        status,
        new Date(createdAt).toISOString(),
        meta ? JSON.stringify(meta) : '',
      ].join('|'),
    )
    .digest('hex');
}

/**
 * Writes one security event. Audit failures are logged but never break the
 * request they describe, and request bodies are never stored (they can hold
 * passwords or customer data).
 */
export async function recordAudit(entry = {}) {
  try {
    const previous = await AuditLogModel.findOne({})
      .sort({ createdAt: -1, _id: -1 })
      .select('hash')
      .lean();

    const createdAt = new Date();
    const base = {
      action: String(entry.action ?? 'unknown').slice(0, 80),
      actorEmail: String(entry.actorEmail ?? '').slice(0, 200),
      path: String(entry.path ?? '').slice(0, 300),
      status: Number(entry.status ?? 0) || 0,
      meta: entry.meta ?? null,
      createdAt,
    };

    await AuditLogModel.create({
      ...base,
      actor: entry.actor ?? null,
      role: String(entry.role ?? '').slice(0, 40),
      ip: String(entry.ip ?? '').slice(0, 60),
      userAgent: String(entry.userAgent ?? '').slice(0, 300),
      method: String(entry.method ?? '').slice(0, 10),
      prevHash: previous?.hash ?? '',
      hash: auditHash({ ...base, prevHash: previous?.hash ?? '' }),
    });
  } catch (error) {
    console.error('[audit] failed to record event:', error.message);
  }
}

/** Records every state-changing admin request after it finishes. */
export function auditAdminActions(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  res.on('finish', () => {
    recordAudit({
      action: `admin.${req.method.toLowerCase()}`,
      actor: req.admin?.id,
      actorEmail: req.admin?.email,
      role: req.admin?.role,
      ip: req.ip,
      userAgent: req.get('user-agent') ?? '',
      method: req.method,
      path: req.originalUrl.split('?')[0],
      status: res.statusCode,
    });
  });

  next();
}
