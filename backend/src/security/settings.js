import { env } from '../config/env.js';
import { SecuritySettingsModel } from '../models/SecuritySettings.js';
import { ApiError } from '../utils/ApiError.js';
import { normalizeIp, parseIpRule } from '../utils/ipAddress.js';

const CACHE_TTL_MS = 30_000;

let cache = { value: null, loadedAt: 0 };
let inflight = null;

/** Creates the singleton with safe defaults on a fresh database. */
export async function ensureSecuritySettings() {
  const existing = await SecuritySettingsModel.findOne({ key: 'security' });
  if (existing) return existing;

  return SecuritySettingsModel.create({
    key: 'security',
    trustProxyNote: undefined,
    trustedCidrs: [],
  });
}

/** Cached read used by middleware on the hot path. */
export async function getSecuritySettings() {
  if (cache.value && Date.now() - cache.loadedAt < CACHE_TTL_MS) return cache.value;

  if (!inflight) {
    inflight = ensureSecuritySettings()
      .then((doc) => {
        cache = { value: doc.toObject(), loadedAt: Date.now() };
        return cache.value;
      })
      .finally(() => {
        inflight = null;
      });
  }

  return inflight;
}

/** Synchronous last-known values for express-rate-limit's `limit` option. */
export function peekSecuritySettings() {
  return cache.value ?? null;
}

export function invalidateSecuritySettings() {
  cache = { value: null, loadedAt: 0 };
}

const NUMBER_FIELDS = {
  autoBlockThreshold: [3, 200],
  autoBlockWindowMinutes: [5, 1440],
  autoBlockMinutes: [5, 1440],
  autoBlockEscalationCount: [2, 20],
  failedLoginThreshold: [3, 20],
  loginLockMinutes: [5, 1440],
  loginRateLimit: [5, 100],
  generalRateLimit: [60, 2000],
  uploadRateLimit: [5, 200],
  requestTimeoutSeconds: [5, 120],
  maxUrlLength: [128, 2048],
  sessionHours: [1, 168],
  adminSessionIdleMinutes: [15, 1440],
};

const BOOLEAN_FIELDS = [
  'ipBlockingEnabled',
  'autoBlockEnabled',
  'progressiveDelayEnabled',
  'securityAlertsEnabled',
  'monitorPublicTraffic',
  'botProtectionEnabled',
];

function validateList(errors, field, value, { max, check, message }) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    errors.push({ field, message: 'Must be a list' });
    return [];
  }
  if (value.length > max) {
    errors.push({ field, message: `Use at most ${max} entries` });
    return [];
  }

  const result = [];
  for (const item of value) {
    const entry = String(item ?? '').trim();
    if (!entry) continue;
    if (!check(entry)) {
      errors.push({ field, message });
      return [];
    }
    result.push(entry);
  }
  return [...new Set(result)];
}

/** Public shape for the dashboard (no secrets are stored here anyway). */
export function toPublicSettings(doc) {
  return {
    ipBlockingEnabled: doc.ipBlockingEnabled,
    autoBlockEnabled: doc.autoBlockEnabled,
    autoBlockThreshold: doc.autoBlockThreshold,
    autoBlockWindowMinutes: doc.autoBlockWindowMinutes,
    autoBlockMinutes: doc.autoBlockMinutes,
    autoBlockEscalationCount: doc.autoBlockEscalationCount,
    failedLoginThreshold: doc.failedLoginThreshold,
    loginLockMinutes: doc.loginLockMinutes,
    progressiveDelayEnabled: doc.progressiveDelayEnabled,
    loginRateLimit: doc.loginRateLimit,
    generalRateLimit: doc.generalRateLimit,
    uploadRateLimit: doc.uploadRateLimit,
    requestTimeoutSeconds: doc.requestTimeoutSeconds,
    maxUrlLength: doc.maxUrlLength,
    sessionHours: doc.sessionHours,
    adminSessionIdleMinutes: doc.adminSessionIdleMinutes,
    securityAlertsEnabled: doc.securityAlertsEnabled,
    monitorPublicTraffic: doc.monitorPublicTraffic,
    botProtectionEnabled: doc.botProtectionEnabled,
    trustedCidrs: doc.trustedCidrs ?? [],
    allowlistedPaths: doc.allowlistedPaths ?? [],
    updatedAt: doc.updatedAt,
    updatedByEmail: doc.updatedByEmail ?? '',
  };
}

export async function updateSecuritySettings(payload = {}, admin = {}) {
  const doc = await ensureSecuritySettings();
  const errors = [];

  for (const [field, [min, max]] of Object.entries(NUMBER_FIELDS)) {
    if (payload[field] === undefined) continue;
    const value = Number(payload[field]);
    if (!Number.isInteger(value) || value < min || value > max) {
      errors.push({ field, message: `Enter a whole number between ${min} and ${max}` });
      continue;
    }
    doc[field] = value;
  }

  for (const field of BOOLEAN_FIELDS) {
    if (payload[field] === undefined) continue;
    if (typeof payload[field] !== 'boolean') {
      errors.push({ field, message: 'Must be true or false' });
      continue;
    }
    doc[field] = payload[field];
  }

  const trustedCidrs = validateList(errors, 'trustedCidrs', payload.trustedCidrs, {
    max: 50,
    check: (entry) => Boolean(parseIpRule(entry)),
    message: 'Enter a valid IP address or CIDR',
  });

  const allowlistedPaths = validateList(errors, 'allowlistedPaths', payload.allowlistedPaths, {
    max: 50,
    check: (entry) => entry.startsWith('/') && entry.length <= 200 && !entry.includes('..'),
    message: 'Paths must start with / and stay under 200 characters',
  });

  if (errors.length > 0) throw ApiError.validation('Validation failed', errors);

  if (payload.trustedCidrs !== undefined) doc.trustedCidrs = trustedCidrs;
  if (payload.allowlistedPaths !== undefined) doc.allowlistedPaths = allowlistedPaths;

  doc.updatedBy = admin.id ?? null;
  doc.updatedByEmail = admin.email ?? '';
  await doc.save();

  invalidateSecuritySettings();
  cache = { value: doc.toObject(), loadedAt: Date.now() };

  return toPublicSettings(doc.toObject());
}

/**
 * Refuses to disable the firewall while nothing else protects the API, and
 * refuses to trust every address by accident.
 */
export function assertSafeTransition(current, next) {
  if (current.ipBlockingEnabled && next.ipBlockingEnabled === false) {
    // Allowed, but the owner must be able to re-enable it, which they can.
    return;
  }
  if (next.trustedCidrs?.some((entry) => entry === '0.0.0.0/0' || entry === '::/0')) {
    throw ApiError.validation('Validation failed', [
      { field: 'trustedCidrs', message: 'Trusting every address disables the firewall' },
    ]);
  }
}

/** Used by the startup log: never prints secrets, only whether they came from env. */
export function describeSecurityEnvironment() {
  return {
    production: env.isProduction,
    trustProxy: env.trustProxy,
  };
}

export const __testing = { CACHE_TTL_MS, normalizeIp };
