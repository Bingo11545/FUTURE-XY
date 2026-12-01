import { IPRuleModel } from '../models/IPRule.js';
import { ApiError } from '../utils/ApiError.js';
import { ipMatchesRule, isLoopbackIp, isPrivateIp, normalizeIp, parseIpRule } from '../utils/ipAddress.js';
import { getSecuritySettings } from './settings.js';

const CACHE_TTL_MS = 15_000;

let cache = { loadedAt: 0, blocks: [], trusted: [], settingsTrusted: [] };
let loading = null;

export const DURATIONS = {
  '15m': 15,
  '1h': 60,
  '6h': 360,
  '24h': 1440,
  '7d': 10080,
  '30d': 43200,
  permanent: null,
};

export function durationMinutes(duration) {
  if (!(duration in DURATIONS)) return undefined;
  return DURATIONS[duration];
}

export function invalidateBlockCache() {
  cache = { loadedAt: 0, blocks: [], trusted: [], settingsTrusted: [] };
}

function toMatcher(row) {
  const rule = parseIpRule(row.value);
  if (!rule) return null;
  return { ...row, rule };
}

/** Loads active rules; called lazily and after every mutation. */
export async function refreshBlockCache() {
  if (Date.now() - cache.loadedAt < CACHE_TTL_MS && cache.loadedAt > 0) return cache;

  if (!loading) {
    loading = (async () => {
      const now = new Date();
      const [blocks, trusted, settings] = await Promise.all([
        IPRuleModel.find({
          kind: 'block',
          status: 'active',
          $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
        })
          .select('value reason expiresAt source hitCount lastHitAt')
          .limit(2000)
          .lean(),
        IPRuleModel.find({ kind: 'trust', status: 'active' })
          .select('value')
          .limit(500)
          .lean(),
        getSecuritySettings(),
      ]);

      const trustedRules = trusted.map(toMatcher).filter(Boolean);
      const settingsTrusted = (settings.trustedCidrs ?? [])
        .map((entry) => {
          const rule = parseIpRule(entry);
          return rule ? { value: entry, rule } : null;
        })
        .filter(Boolean);

      cache = {
        loadedAt: Date.now(),
        blocks: blocks.map(toMatcher).filter(Boolean),
        trusted: trustedRules,
        settingsTrusted,
      };
      return cache;
    })().finally(() => {
      loading = null;
    });
  }

  return loading;
}

/** True when an address is on any trusted list (manual entries win). */
export async function isTrustedIp(ip) {
  const normalized = normalizeIp(ip);
  if (!normalized) return false;
  if (isLoopbackIp(normalized)) return true;

  const current = await refreshBlockCache();
  return [...current.trusted, ...current.settingsTrusted].some((row) =>
    ipMatchesRule(normalized, row.rule),
  );
}

/**
 * The hot-path check. Returns the matching block rule, or null.
 * Trusted and private addresses are never blocked, which protects shared
 * networks, NAT gateways and monitoring probes from self-inflicted outages.
 */
export async function findBlockForIp(ip) {
  const normalized = normalizeIp(ip);
  if (!normalized || normalized === 'unknown') return null;

  const settings = await getSecuritySettings();
  if (!settings.ipBlockingEnabled) return null;

  if (isLoopbackIp(normalized)) return null;
  if (await isTrustedIp(normalized)) return null;

  const current = await refreshBlockCache();
  return current.blocks.find((row) => ipMatchesRule(normalized, row.rule)) ?? null;
}

export async function recordBlockHit(ruleId) {
  // Best effort: a failed counter must never slow a blocked request down.
  IPRuleModel.updateOne({ _id: ruleId }, { $inc: { hitCount: 1 }, $set: { lastHitAt: new Date() } })
    .catch(() => {});
}

const SELF_PROTECTION_MESSAGE =
  'This address is your current connection. Blocking it would lock you out of the dashboard.';

/**
 * Creates (or refreshes) a block or trust entry. Blocks refuse to target the
 * caller's own address unless they explicitly confirm, which is what prevents
 * an admin from locking themselves out.
 */
export async function createRule({
  kind,
  value,
  reason = '',
  note = '',
  duration = '24h',
  admin,
  source = 'manual',
  eventId = null,
  currentIp = '',
  confirmSelfBlock = false,
  country = '',
}) {
  if (kind !== 'block' && kind !== 'trust') throw ApiError.badRequest('Unknown rule type');

  const parsed = parseIpRule(value);
  if (!parsed) {
    throw ApiError.validation('Validation failed', [
      { field: 'value', message: 'Enter a valid IPv4, IPv6 address or CIDR range' },
    ]);
  }

  const normalized = parsed.value;
  const isSelf = currentIp && normalizeIp(currentIp) === normalizeIp(normalized.split('/')[0]);

  if (kind === 'block' && isSelf && !confirmSelfBlock) {
    throw ApiError.badRequest(SELF_PROTECTION_MESSAGE);
  }

  if (kind === 'block' && parsed.isRange && parsed.prefix < (parsed.version === 4 ? 8 : 16)) {
    throw ApiError.validation('Validation failed', [
      {
        field: 'value',
        message: `Ranges wider than /${parsed.version === 4 ? 8 : 16} are refused to avoid blocking whole networks`,
      },
    ]);
  }

  if (kind === 'trust' && (parsed.version === 4 ? parsed.prefix < 16 : parsed.prefix < 32)) {
    throw ApiError.validation('Validation failed', [
      { field: 'value', message: 'Trusted ranges must be at least a /16 (IPv4) or /32 (IPv6)' },
    ]);
  }

  const expiresAt =
    kind === 'trust' || DURATIONS[duration] === null
      ? null
      : new Date(Date.now() + DURATIONS[duration] * 60 * 1000);

  if (kind === 'block' && duration !== 'permanent' && !(duration in DURATIONS)) {
    throw ApiError.validation('Validation failed', [
      { field: 'duration', message: 'Choose a block duration' },
    ]);
  }

  const existing = await IPRuleModel.findOne({ kind, value: normalized, status: 'active' });

  if (existing) {
    existing.reason = String(reason || existing.reason).slice(0, 200);
    existing.note = String(note || existing.note).slice(0, 1000);
    existing.expiresAt = expiresAt;
    existing.source = source;
    existing.createdBy = admin?.id ?? existing.createdBy ?? null;
    existing.createdByEmail = admin?.email ?? existing.createdByEmail ?? '';
    await existing.save();
    invalidateBlockCache();
    return existing.toObject();
  }

  const created = await IPRuleModel.create({
    kind,
    value: normalized,
    ipType: parsed.version === 4 ? 'ipv4' : 'ipv6',
    isRange: parsed.isRange,
    rangeStart: parsed.start.toString(),
    rangeEnd: parsed.end.toString(),
    prefix: parsed.isRange ? parsed.prefix : null,
    reason: String(reason).slice(0, 200),
    note: String(note).slice(0, 1000),
    source,
    status: 'active',
    expiresAt,
    createdBy: admin?.id ?? null,
    createdByEmail: admin?.email ?? '',
    eventId,
    country: String(country ?? '').slice(0, 2),
  });

  invalidateBlockCache();
  return created.toObject();
}

export async function removeRule(id, admin, { reason = '' } = {}) {
  const rule = await IPRuleModel.findById(id);
  if (!rule) throw ApiError.notFound('That entry no longer exists');

  rule.status = 'removed';
  rule.removedAt = new Date();
  rule.removedBy = admin?.id ?? null;
  rule.removedByEmail = admin?.email ?? '';
  rule.removeReason = String(reason).slice(0, 200);
  await rule.save();

  invalidateBlockCache();
  return rule.toObject();
}

export async function updateRule(id, { note, reason, expiresAt }) {
  const rule = await IPRuleModel.findById(id);
  if (!rule) throw ApiError.notFound('That entry no longer exists');

  if (note !== undefined) rule.note = String(note).slice(0, 1000);
  if (reason !== undefined) rule.reason = String(reason).slice(0, 200);
  if (expiresAt !== undefined) {
    if (expiresAt === null) {
      if (rule.kind === 'block') rule.expiresAt = null;
    } else {
      const date = new Date(expiresAt);
      if (Number.isNaN(date.getTime())) throw ApiError.badRequest('Invalid expiry date');
      rule.expiresAt = date;
    }
  }

  await rule.save();
  invalidateBlockCache();
  return rule.toObject();
}

/** Marks lapsed blocks as expired; keeps the history readable. */
export async function expireBlocks() {
  const now = new Date();
  const result = await IPRuleModel.updateMany(
    { kind: 'block', status: 'active', expiresAt: { $ne: null, $lte: now } },
    { $set: { status: 'expired', expiredAt: now } },
  );

  if (result.modifiedCount > 0) invalidateBlockCache();
  return result.modifiedCount ?? 0;
}

/** Used by the detector: skips private, trusted and loopback addresses. */
export async function shouldAutoBlock(ip) {
  const normalized = normalizeIp(ip);
  if (!normalized || normalized === 'unknown') return false;
  if (isLoopbackIp(normalized) || isPrivateIp(normalized)) return false;
  if (await isTrustedIp(normalized)) return false;
  return true;
}
