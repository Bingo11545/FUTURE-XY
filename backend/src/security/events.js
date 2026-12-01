import { SecurityEventModel } from '../models/SecurityEvent.js';
import { IPRuleModel } from '../models/IPRule.js';
import { redisLike } from './rateStore.js';
import { clientIp, normalizeIp } from '../utils/ipAddress.js';
import { createRule, shouldAutoBlock } from './blocks.js';
import { getSecuritySettings } from './settings.js';

export const EVENT_TYPES = {
  RATE_LIMIT: 'rate_limit.exceeded',
  LOGIN_FAILED: 'auth.login.failed',
  LOGIN_LOCKED: 'auth.login.locked',
  LOGIN_SUCCESS: 'auth.login.success',
  LOGIN_NEW_IP: 'auth.login.new_ip',
  PASSWORD_CHANGED: 'auth.password.changed',
  UNAUTHORIZED: 'access.unauthorized',
  FORBIDDEN: 'access.forbidden',
  SCAN: 'scan.path',
  INJECTION: 'injection.pattern',
  MALFORMED: 'request.malformed',
  BOT: 'bot.detected',
  IP_BLOCKED: 'ip.blocked',
  IP_UNBLOCKED: 'ip.unblocked',
  IP_TRUSTED: 'ip.trusted',
  IP_AUTO_BLOCKED: 'ip.auto_blocked',
  SESSION_REVOKED: 'session.revoked',
  SETTINGS_CHANGED: 'security.settings_changed',
  SERVER_ERROR: 'server.error',
  REVIEW: 'security.review_required',
  EXPORT: 'data.export',
  DELETE: 'data.delete',
  ERROR: 'security.error',
};

/** Detections that may lead to an automatic response when repeated. */
const AUTO_RESPONSE_TYPES = new Set([
  EVENT_TYPES.RATE_LIMIT,
  EVENT_TYPES.LOGIN_FAILED,
  EVENT_TYPES.UNAUTHORIZED,
  EVENT_TYPES.SCAN,
  EVENT_TYPES.INJECTION,
  EVENT_TYPES.MALFORMED,
  EVENT_TYPES.BOT,
]);

const SEVERITIES = new Set(['low', 'medium', 'high', 'critical']);
const ACTIONS = new Set(['none', 'monitor', 'throttle', 'block', 'review', 'allow']);

/** In-memory throttle so a flood cannot fill the events collection. */
const recentWrites = new Map();
const WRITE_DEDUPE_MS = 30_000;

function shouldWrite(key) {
  const now = Date.now();
  const previous = recentWrites.get(key);
  if (previous && now - previous < WRITE_DEDUPE_MS) return false;
  recentWrites.set(key, now);

  if (recentWrites.size > 5000) {
    for (const [entry, timestamp] of recentWrites) {
      if (now - timestamp > WRITE_DEDUPE_MS) recentWrites.delete(entry);
    }
  }
  return true;
}

export function countryFromRequest(req) {
  const raw =
    req?.get?.('cf-ipcountry') ??
    req?.get?.('x-vercel-ip-country') ??
    req?.get?.('x-country-code') ??
    '';
  const code = String(raw).trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) && code !== 'XX' ? code : '';
}

function cleanMeta(meta) {
  if (!meta || typeof meta !== 'object') return null;
  try {
    const json = JSON.stringify(meta);
    if (json.length > 2000) return null;
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * Writes one event (deduplicated per address+type) and returns it. The write is
 * awaited so callers can rely on the record existing, but failures never break
 * the request they describe.
 */
export async function recordSecurityEvent({
  type,
  severity = 'low',
  action = 'monitor',
  req,
  ip,
  country,
  description = '',
  meta = null,
  admin = null,
  requiresReview = false,
  dedupe = true,
}) {
  const address = normalizeIp(ip ?? (req ? clientIp(req) : '')) || 'unknown';
  const safeType = String(type ?? 'unknown').slice(0, 60);

  if (dedupe && !shouldWrite(`${address}|${safeType}`)) return null;

  try {
    return await SecurityEventModel.create({
      type: safeType,
      severity: SEVERITIES.has(severity) ? severity : 'low',
      action: ACTIONS.has(action) ? action : 'monitor',
      ip: address,
      country: String(country ?? (req ? countryFromRequest(req) : '')).slice(0, 2),
      method: String(req?.method ?? '').slice(0, 10),
      path: String(req?.originalUrl ?? req?.path ?? '').split('?')[0].slice(0, 300),
      statusCode: Number(req?.res?.statusCode ?? 0) || 0,
      userAgent: String(req?.get?.('user-agent') ?? '').slice(0, 300),
      description: String(description).slice(0, 300),
      admin: admin?.id ?? null,
      adminEmail: String(admin?.email ?? '').slice(0, 200),
      meta: cleanMeta(meta),
      requiresReview: Boolean(requiresReview),
    });
  } catch (error) {
    console.error('[security] failed to record event:', error.message);
    return null;
  }
}

/**
 * Counts recent detections for an address and returns the response level:
 * 0 none, 2 throttle, 3 block, 4 review. It never blocks weak single signals,
 * never blocks trusted/private addresses and never issues a permanent ban.
 */
export async function evaluateAutoResponse(ip, type, req, { detections } = {}) {
  const address = normalizeIp(ip);
  if (!address || address === 'unknown') return { level: 0 };

  const settings = await getSecuritySettings();
  if (!settings.autoBlockEnabled) return { level: 0 };
  if (!AUTO_RESPONSE_TYPES.has(type)) return { level: 0 };
  if (!(await shouldAutoBlock(address))) return { level: 0 };

  const windowStart = new Date(Date.now() - settings.autoBlockWindowMinutes * 60 * 1000);
  const [storedCount, recentBlocks] = await Promise.all([
    SecurityEventModel.countDocuments({
      ip: address,
      createdAt: { $gte: windowStart },
      type: { $in: [...AUTO_RESPONSE_TYPES] },
    }),
    IPRuleModel.countDocuments({
      kind: 'block',
      source: 'auto',
      value: address,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    }),
  ]);

  // Event rows are de-duplicated per address and type, so the caller also
  // passes the number of detections it actually observed.
  const count = Math.max(Number(detections) || 0, storedCount);

  if (count < settings.autoBlockThreshold) {
    return {
      level: count >= Math.max(3, Math.ceil(settings.autoBlockThreshold / 2)) ? 2 : 0,
      count,
    };
  }

  if (recentBlocks >= settings.autoBlockEscalationCount) {
    return { level: 4, count };
  }

  const existing = await IPRuleModel.findOne({ kind: 'block', value: address, status: 'active' });
  if (existing) return { level: 3, count, rule: existing.toObject() };

  const rule = await createRule({
    kind: 'block',
    value: address,
    reason: `Automatic block after ${count} ${type} detections`,
    duration: '1h',
    source: 'auto',
    admin: null,
  });

  // Override the duration with the configured value (createRule stores a 1h default).
  await IPRuleModel.updateOne(
    { _id: rule._id },
    { $set: { expiresAt: new Date(Date.now() + settings.autoBlockMinutes * 60 * 1000) } },
  ).catch(() => {});

  await recordSecurityEvent({
    type: EVENT_TYPES.IP_AUTO_BLOCKED,
    severity: 'high',
    action: 'block',
    req,
    ip: address,
    description: `Address blocked automatically for ${settings.autoBlockMinutes} minutes`,
    meta: { reason: type, detections: count },
    dedupe: false,
  });

  return { level: 3, count, rule };
}

/**
 * Single entry point for detection: counts the attempt, stores one event row per
 * window, and lets the auto-response engine decide what to do.
 */
export async function noteDetection(
  req,
  type,
  { severity = 'medium', description = '', action = 'monitor', meta = null } = {},
) {
  const settings = await getSecuritySettings();
  const ip = normalizeIp(req ? clientIp(req) : '');
  const windowMs = (settings.autoBlockWindowMinutes ?? 15) * 60 * 1000;
  const hit = redisLike.hit(`detect:${ip}`, windowMs);

  await recordSecurityEvent({ type, severity, action, req, ip, description, meta });

  try {
    return await evaluateAutoResponse(ip, type, req, { detections: hit.count });
  } catch (error) {
    console.error('[security] auto-response failed:', error.message);
    return { level: 0 };
  }
}

/** Records the level-4 review event once the escalation threshold is reached. */
export async function escalateForReview(req, ip, reason) {
  return recordSecurityEvent({
    type: EVENT_TYPES.REVIEW,
    severity: 'critical',
    action: 'review',
    req,
    ip,
    description: reason,
    requiresReview: true,
    dedupe: false,
  });
}

export const __testing = { recentWrites, AUTO_RESPONSE_TYPES, redisLike };
