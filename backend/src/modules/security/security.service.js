import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { AuditLogModel } from '../../models/AuditLog.js';
import { AdminSessionModel } from '../../models/AdminSession.js';
import { IPRuleModel } from '../../models/IPRule.js';
import { SecurityEventModel } from '../../models/SecurityEvent.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/ApiResponse.js';
import { auditHash, recordAudit } from '../../utils/audit.js';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, escapeRegex } from '@futurexy/shared/server';
import { normalizeIp, parseIpRule } from '../../utils/ipAddress.js';
import { DURATIONS, createRule, expireBlocks, removeRule, updateRule } from '../../security/blocks.js';
import { EVENT_TYPES, recordSecurityEvent } from '../../security/events.js';
import { getSecuritySettings, toPublicSettings, updateSecuritySettings } from '../../security/settings.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const escape = (value) => escapeRegex(String(value ?? '').trim());

function parsePage(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Number.parseInt(query.limit, 10) || DEFAULT_PAGE_SIZE));
  return { page, limit, skip: (page - 1) * limit };
}

function rangeFilter(query = {}) {
  const now = Date.now();
  const presets = { '24h': DAY, '7d': 7 * DAY, '30d': 30 * DAY, '90d': 90 * DAY };
  const range = String(query.range ?? '');

  if (presets[range]) return { $gte: new Date(now - presets[range]) };

  if (query.from || query.to) {
    const from = query.from ? new Date(`${query.from}T00:00:00.000Z`) : null;
    const to = query.to ? new Date(`${query.to}T23:59:59.999Z`) : null;
    const filter = {};
    if (from && !Number.isNaN(from.getTime())) filter.$gte = from;
    if (to && !Number.isNaN(to.getTime())) filter.$lte = to;
    if (Object.keys(filter).length > 0) return filter;
  }

  return { $gte: new Date(now - 7 * DAY) };
}

/** Everything the Security Center overview needs, in one round trip. */
export async function getOverview() {
  const since24h = new Date(Date.now() - DAY);
  const settings = await getSecuritySettings();

  const [
    blockedTotal,
    tempBlocks,
    failedLogins,
    suspicious,
    criticalOpen,
    rateLimits,
    unauthorized,
    activeSessions,
    recentEvents,
    topOffenders,
    severityBreakdown,
    lastBlock,
  ] = await Promise.all([
    IPRuleModel.countDocuments({ kind: 'block', status: 'active' }),
    IPRuleModel.countDocuments({
      kind: 'block',
      status: 'active',
      expiresAt: { $ne: null, $gt: new Date() },
    }),
    SecurityEventModel.countDocuments({
      type: EVENT_TYPES.LOGIN_FAILED,
      createdAt: { $gte: since24h },
    }),
    SecurityEventModel.countDocuments({
      type: { $in: [EVENT_TYPES.SCAN, EVENT_TYPES.INJECTION, EVENT_TYPES.BOT, EVENT_TYPES.MALFORMED] },
      createdAt: { $gte: since24h },
    }),
    SecurityEventModel.countDocuments({
      requiresReview: true,
      handled: false,
      createdAt: { $gte: since24h },
    }),
    SecurityEventModel.countDocuments({
      type: EVENT_TYPES.RATE_LIMIT,
      createdAt: { $gte: since24h },
    }),
    SecurityEventModel.countDocuments({
      type: { $in: [EVENT_TYPES.UNAUTHORIZED, EVENT_TYPES.FORBIDDEN] },
      createdAt: { $gte: since24h },
    }),
    AdminSessionModel.countDocuments({
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }),
    SecurityEventModel.find({}).sort({ createdAt: -1 }).limit(12).lean(),
    SecurityEventModel.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 7 * DAY) }, ip: { $nin: ['', 'unknown'] } } },
      {
        $group: {
          _id: '$ip',
          events: { $sum: 1 },
          lastSeen: { $max: '$createdAt' },
          severity: { $max: '$severity' },
          country: { $first: '$country' },
        },
      },
      { $sort: { events: -1 } },
      { $limit: 5 },
    ]),
    SecurityEventModel.aggregate([
      { $match: { createdAt: { $gte: since24h } } },
      { $group: { _id: '$severity', count: { $sum: 1 } } },
    ]),
    IPRuleModel.findOne({ kind: 'block' }).sort({ createdAt: -1 }).lean(),
  ]);

  return {
    status: {
      ipBlocking: settings.ipBlockingEnabled,
      autoBlock: settings.autoBlockEnabled,
      alerts: settings.securityAlertsEnabled,
      monitorPublicTraffic: settings.monitorPublicTraffic,
      mfa: false,
      https: env.isProduction,
    },
    counts: {
      blockedTotal,
      tempBlocks,
      failedLogins,
      suspicious,
      criticalOpen,
      rateLimits,
      unauthorized,
      activeSessions,
      events24h: severityBreakdown.reduce((total, row) => total + row.count, 0),
    },
    severity: severityBreakdown.reduce((acc, row) => ({ ...acc, [row._id]: row.count }), {}),
    settings: toPublicSettings(settings),
    recentEvents,
    topOffenders: topOffenders.map((row) => ({
      ip: row._id,
      events: row.events,
      lastSeen: row.lastSeen,
      severity: row.severity,
      country: row.country,
    })),
    lastBlock,
  };
}

export async function listEvents(query = {}) {
  const { page, limit, skip } = parsePage(query);
  const filter = {};

  const createdAt = rangeFilter(query);
  if (createdAt) filter.createdAt = createdAt;

  if (typeof query.type === 'string' && query.type) filter.type = query.type;
  if (typeof query.severity === 'string' && query.severity) filter.severity = query.severity;
  if (typeof query.action === 'string' && query.action) filter.action = query.action;
  if (typeof query.country === 'string' && query.country) {
    filter.country = query.country.toUpperCase().slice(0, 2);
  }
  if (typeof query.ip === 'string' && query.ip.trim()) {
    filter.ip = { $regex: `^${escape(query.ip.trim())}`, $options: 'i' };
  }
  if (query.status === 'open') filter.handled = false;
  if (query.status === 'handled') filter.handled = true;
  if (query.status === 'review') filter.requiresReview = true;

  const [items, total] = await Promise.all([
    SecurityEventModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    SecurityEventModel.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination({ page, limit, total }) };
}

export async function getEvent(id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest('Invalid event id');
  const event = await SecurityEventModel.findById(id).lean();
  if (!event) throw ApiError.notFound('Event not found');

  const related = await SecurityEventModel.find({ ip: event.ip, _id: { $ne: event._id } })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  return { event, related };
}

export async function handleEvent(id, { note = '' } = {}, admin = {}) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest('Invalid event id');
  const event = await SecurityEventModel.findById(id);
  if (!event) throw ApiError.notFound('Event not found');

  event.handled = true;
  event.handledBy = admin.id ?? null;
  event.handledByEmail = admin.email ?? '';
  event.handledAt = new Date();
  event.handleNote = String(note).slice(0, 500);
  await event.save();

  await recordAudit({
    action: 'security.event.handled',
    actor: admin.id,
    actorEmail: admin.email,
    role: admin.role,
    path: '/api/v1/admin/security/events',
    status: 200,
    meta: { eventId: id, type: event.type },
  });

  return event.toObject();
}

/** Block / trust list with filters and pagination. */
export async function listRules(query = {}) {
  const { page, limit, skip } = parsePage(query);
  const kind = query.kind === 'trust' ? 'trust' : 'block';
  const filter = { kind };

  if (query.status && query.status !== 'all') {
    if (['active', 'expired', 'removed'].includes(query.status)) filter.status = query.status;
  } else if (!query.status) {
    filter.status = 'active';
  }

  if (typeof query.country === 'string' && query.country) {
    filter.country = query.country.toUpperCase().slice(0, 2);
  }
  if (typeof query.source === 'string' && ['manual', 'auto'].includes(query.source)) {
    filter.source = query.source;
  }
  if (typeof query.search === 'string' && query.search.trim()) {
    const pattern = escape(query.search.trim());
    filter.$or = [
      { value: { $regex: pattern, $options: 'i' } },
      { reason: { $regex: pattern, $options: 'i' } },
      { note: { $regex: pattern, $options: 'i' } },
      { createdByEmail: { $regex: pattern, $options: 'i' } },
    ];
  }
  if (query.from || query.to) {
    const range = rangeFilter({ from: query.from, to: query.to });
    if (range) filter.createdAt = range;
  }

  const [items, total] = await Promise.all([
    IPRuleModel.find(filter).sort({ status: 1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    IPRuleModel.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination({ page, limit, total }) };
}

export async function addBlock(payload = {}, admin = {}, req) {
  const value = String(payload.value ?? '').trim();
  const parsed = parseIpRule(value);
  if (!parsed) {
    throw ApiError.validation('Validation failed', [
      { field: 'value', message: 'Enter a valid IPv4, IPv6 address or CIDR range' },
    ]);
  }

  const duration = String(payload.duration ?? '24h');
  if (!(duration in DURATIONS)) {
    throw ApiError.validation('Validation failed', [
      { field: 'duration', message: 'Choose a block duration' },
    ]);
  }

  const reason = String(payload.reason ?? '').trim();
  if (reason.length < 3) {
    throw ApiError.validation('Validation failed', [
      { field: 'reason', message: 'Describe why this address is being blocked' },
    ]);
  }

  const rule = await createRule({
    kind: 'block',
    value,
    reason,
    note: String(payload.note ?? '').trim(),
    duration,
    admin,
    source: 'manual',
    currentIp: req ? req.ip : '',
    confirmSelfBlock: payload.confirmSelfBlock === true,
    country: payload.country,
  });

  await recordAudit({
    action: 'security.ip.block',
    actor: admin.id,
    actorEmail: admin.email,
    role: admin.role,
    ip: req?.ip,
    path: '/api/v1/admin/security/blocks',
    status: 201,
    meta: { value: rule.value, duration, reason: rule.reason },
  });

  await recordSecurityEvent({
    type: EVENT_TYPES.IP_BLOCKED,
    severity: duration === 'permanent' ? 'high' : 'medium',
    action: 'block',
    ip: rule.value.split('/')[0],
    description: `Blocked by ${admin.email ?? 'admin'} for ${duration}`,
    meta: { value: rule.value, duration, reason: rule.reason },
    admin,
    dedupe: false,
  });

  return rule;
}

export async function addTrusted(payload = {}, admin = {}, req) {
  const rule = await createRule({
    kind: 'trust',
    value: payload.value,
    reason: String(payload.reason ?? 'Trusted address').trim(),
    note: String(payload.note ?? '').trim(),
    duration: 'permanent',
    admin,
    source: 'manual',
    currentIp: req ? req.ip : '',
  });

  await recordAudit({
    action: 'security.ip.trust',
    actor: admin.id,
    actorEmail: admin.email,
    role: admin.role,
    ip: req?.ip,
    path: '/api/v1/admin/security/trusted',
    status: 201,
    meta: { value: rule.value },
  });

  await recordSecurityEvent({
    type: EVENT_TYPES.IP_TRUSTED,
    severity: 'low',
    action: 'allow',
    ip: rule.value.split('/')[0],
    description: `Trusted by ${admin.email ?? 'admin'}`,
    meta: { value: rule.value },
    admin,
    dedupe: false,
  });

  return rule;
}

export async function unblock(id, admin = {}, req, reason = '') {
  const rule = await removeRule(id, admin, { reason });

  await recordAudit({
    action: 'security.ip.unblock',
    actor: admin.id,
    actorEmail: admin.email,
    role: admin.role,
    ip: req?.ip,
    path: `/api/v1/admin/security/blocks/${id}`,
    status: 200,
    meta: { value: rule.value },
  });

  await recordSecurityEvent({
    type: EVENT_TYPES.IP_UNBLOCKED,
    severity: 'low',
    action: 'allow',
    ip: rule.value.split('/')[0],
    description: `Removed by ${admin.email ?? 'admin'}${reason ? `: ${reason}` : ''}`,
    meta: { value: rule.value },
    admin,
    dedupe: false,
  });

  return rule;
}

export async function editRule(id, payload, admin, req) {
  const rule = await updateRule(id, payload);
  await recordAudit({
    action: 'security.ip.updated',
    actor: admin.id,
    actorEmail: admin.email,
    role: admin.role,
    ip: req?.ip,
    path: `/api/v1/admin/security/blocks/${id}`,
    status: 200,
    meta: { value: rule.value },
  });
  return rule;
}

/** IP drill-down used by both Security Center and the analytics visitor modal. */
export async function getIpDetail(rawIp) {
  const ip = normalizeIp(rawIp);
  if (!ip) throw ApiError.badRequest('Invalid IP address');

  const [events, block, trusted, visitor] = await Promise.all([
    SecurityEventModel.find({ ip }).sort({ createdAt: -1 }).limit(50).lean(),
    IPRuleModel.findOne({ kind: 'block', value: ip, status: 'active' }).lean(),
    IPRuleModel.findOne({ kind: 'trust', value: ip, status: 'active' }).lean(),
    SecurityEventModel.countDocuments({ ip }),
  ]);

  return {
    ip,
    blocked: Boolean(block),
    block: block ?? null,
    trusted: Boolean(trusted),
    eventCount: visitor,
    events,
  };
}

export async function listSessions(admin = {}, { all = false } = {}) {
  const filter = { revokedAt: null, expiresAt: { $gt: new Date() } };
  if (!all) filter.admin = admin.id;

  const sessions = await AdminSessionModel.find(filter)
    .sort({ lastSeenAt: -1 })
    .limit(50)
    .lean();

  return sessions.map((session) => ({
    id: String(session._id),
    sessionId: session.sessionId,
    adminEmail: session.adminEmail,
    role: session.role,
    ip: session.ip,
    country: session.country,
    city: session.city,
    browser: session.browser,
    os: session.os,
    device: session.device,
    createdAt: session.createdAt,
    lastSeenAt: session.lastSeenAt,
    expiresAt: session.expiresAt,
    current: false,
  }));
}

export async function revokeSessionRecord(id, admin = {}, req, currentSessionId = '') {
  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest('Invalid session id');
  const session = await AdminSessionModel.findById(id);
  if (!session) throw ApiError.notFound('Session not found');

  // Non-owners may only end their own sessions.
  if (String(session.admin) !== String(admin.id) && !['owner', 'admin'].includes(admin.role)) {
    throw ApiError.forbidden();
  }
  if (session.revokedAt) return { alreadyRevoked: true };

  session.revokedAt = new Date();
  session.revokedReason = 'revoked-by-admin';
  session.revokedBy = admin.id ?? null;
  session.revokedByEmail = admin.email ?? '';
  await session.save();

  await recordAudit({
    action: 'security.session.revoked',
    actor: admin.id,
    actorEmail: admin.email,
    role: admin.role,
    ip: req?.ip,
    path: '/api/v1/admin/security/sessions',
    status: 200,
    meta: { target: session.adminEmail, sessionId: session.sessionId },
  });

  await recordSecurityEvent({
    type: EVENT_TYPES.SESSION_REVOKED,
    severity: 'low',
    action: 'allow',
    ip: session.ip,
    description: `Session revoked by ${admin.email ?? 'admin'}`,
    admin,
    dedupe: false,
  });

  return { revoked: true, self: session.sessionId === currentSessionId };
}

export async function revokeOtherSessions(admin = {}, req, currentSessionId = '') {
  const result = await AdminSessionModel.updateMany(
    { admin: admin.id, revokedAt: null, sessionId: { $ne: currentSessionId } },
    { $set: { revokedAt: new Date(), revokedReason: 'revoked-others' } },
  );

  await recordAudit({
    action: 'security.session.revoked_others',
    actor: admin.id,
    actorEmail: admin.email,
    role: admin.role,
    ip: req?.ip,
    path: '/api/v1/admin/security/sessions/revoke-others',
    status: 200,
  });

  return { revoked: result.modifiedCount ?? 0 };
}

export async function getSettings() {
  const settings = await getSecuritySettings();
  return toPublicSettings(settings);
}

export async function saveSettings(payload, admin, req) {
  const before = await getSecuritySettings();
  const updated = await updateSecuritySettings(payload, admin);

  await recordAudit({
    action: 'security.settings.changed',
    actor: admin.id,
    actorEmail: admin.email,
    role: admin.role,
    ip: req?.ip,
    path: '/api/v1/admin/security/settings',
    status: 200,
    meta: { changed: Object.keys(payload ?? {}) },
  });

  await recordSecurityEvent({
    type: EVENT_TYPES.SETTINGS_CHANGED,
    severity: 'high',
    action: 'allow',
    ip: req?.ip,
    description: 'Security settings changed',
    admin,
    meta: { changed: Object.keys(payload ?? {}), before: { ipBlocking: before.ipBlockingEnabled } },
    dedupe: false,
  });

  return updated;
}

/** Recomputes the audit hash chain over the most recent entries. */
export async function verifyAuditChain(limit = 500) {
  const cap = Math.min(2000, Math.max(10, Number(limit) || 500));
  const entries = await AuditLogModel.find({})
    .sort({ createdAt: -1, _id: -1 })
    .limit(cap)
    .lean();

  const ordered = entries.reverse();
  let broken = null;
  let previousHash = '';

  for (const entry of ordered) {
    if (entry.prevHash && entry.prevHash !== previousHash) {
      broken = { id: String(entry._id), reason: 'broken-link', createdAt: entry.createdAt };
      break;
    }

    const expected = auditHash({
      prevHash: entry.prevHash ?? '',
      action: entry.action,
      actorEmail: entry.actorEmail,
      path: entry.path,
      status: entry.status,
      createdAt: entry.createdAt,
      meta: entry.meta,
    });

    if (entry.hash && entry.hash !== expected) {
      broken = { id: String(entry._id), reason: 'hash-mismatch', createdAt: entry.createdAt };
      break;
    }

    previousHash = entry.hash;
  }

  return { checked: ordered.length, ok: broken === null, broken };
}

/** Maintenance hook: expires lapsed blocks so they stop matching. */
export async function runSecurityMaintenance() {
  const expired = await expireBlocks();
  return { expired };
}

let maintenanceTimer = null;

/** Runs once at boot, then every five minutes; unref'd so it never blocks exit. */
export function startSecurityMaintenance() {
  runSecurityMaintenance().catch((error) => {
    console.error('[security] maintenance failed:', error.message);
  });

  maintenanceTimer = setInterval(() => {
    runSecurityMaintenance().catch((error) => {
      console.error('[security] maintenance failed:', error.message);
    });
  }, 5 * 60 * 1000);
  maintenanceTimer.unref?.();
}

export function stopSecurityMaintenance() {
  if (maintenanceTimer) clearInterval(maintenanceTimer);
  maintenanceTimer = null;
}
