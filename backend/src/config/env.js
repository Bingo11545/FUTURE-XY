import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { isPrivateIp, parseIp, parseIpRule } from '../utils/ipAddress.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(here, '../..');
const repoRoot = path.resolve(backendRoot, '..');

const VALID_NODE_ENVS = new Set(['development', 'production', 'test']);
const nodeEnv = (process.env.NODE_ENV ?? 'development').trim();
if (!VALID_NODE_ENVS.has(nodeEnv)) {
  throw new Error(`[env] NODE_ENV must be one of development, production, test (got "${nodeEnv}")`);
}
const isProduction = nodeEnv === 'production';

// One .env at the repository root. A backend/.env may override it in local
// development only: in production the hosting environment must be authoritative,
// so a stray file cannot silently replace deployed secrets.
dotenv.config({ path: path.join(repoRoot, '.env') });
if (!isProduction) {
  dotenv.config({ path: path.join(backendRoot, '.env'), override: true });
}

const KNOWN_WEAK_SECRETS = new Set([
  'dev-only-session-secret-change-me',
  'dev-only-cookie-secret-change-me',
  'replace-with-a-long-random-string',
  'replace-with-another-long-random-string',
  'change-me',
  'changeme',
  'secret',
  'future-xy',
  'password',
]);

const KNOWN_WEAK_PASSWORDS = new Set([
  'change-me-please',
  'changeme',
  'password',
  'password123',
  'administrator',
  'admin123456',
  'futurexy123',
]);

function requireEnv(key) {
  const value = String(process.env[key] ?? '').trim();
  if (!value) {
    throw new Error(
      `[env] Missing required environment variable ${key}. Configure ${key} in your root .env file or hosting environment.`,
    );
  }
  return value;
}

/**
 * Shared URL rules for configuration values.
 *
 * `requireOrigin` rejects paths, queries and fragments so a value that is used
 * as a browser origin (CORS, cookies, redirect links) cannot carry extra parts.
 * Production values must use HTTPS; HTTP stays valid for local development and
 * the automated tests.
 */
function validateUrlList(key, rawValue, { requireOrigin = false } = {}) {
  const parts = String(rawValue)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    throw new Error(`[env] ${key} must contain at least one valid http:// or https:// URL`);
  }

  const normalized = [];

  for (const item of parts) {
    if (item === '*') {
      throw new Error(`[env] ${key} must list explicit URLs; a wildcard is not allowed`);
    }

    let parsed;
    try {
      parsed = new URL(item);
    } catch {
      throw new Error(`[env] ${key} contains an invalid URL: "${item}"`);
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error(`[env] ${key} URL must use http:// or https:// (got "${item}")`);
    }

    if (parsed.username || parsed.password) {
      throw new Error(`[env] ${key} must not contain credentials (got "${item}")`);
    }

    if (isProduction && parsed.protocol !== 'https:') {
      throw new Error(
        `[env] ${key} must use https:// in production (got "${item}"). Use https://${parsed.host}`,
      );
    }

    if (requireOrigin) {
      if (parsed.pathname !== '/' || parsed.search || parsed.hash) {
        throw new Error(`[env] ${key} must be a bare origin such as https://example.com (got "${item}")`);
      }
      if (isProduction) {
        assertPublicHost(key, parsed);
      }
      normalized.push(parsed.origin);
    } else {
      normalized.push(item.replace(/\/+$/, '') || `${parsed.origin}`);
    }
  }

  return normalized.join(',');
}

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0']);

/**
 * Local addresses must never appear in a production allowlist. This keeps a
 * development origin from becoming a trusted site by accident.
 */
function assertPublicHost(key, url) {
  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (LOOPBACK_HOSTS.has(host) || host.endsWith('.localhost') || host.endsWith('.local')) {
    throw new Error(`[env] ${key} must not point to a local address in production (got "${host}")`);
  }
  if (parseIp(host) && isPrivateIp(host)) {
    throw new Error(`[env] ${key} must not point to a private address in production (got "${host}")`);
  }
}

/**
 * Secrets must be long, varied and unique. Reuse between the session and cookie
 * secrets is refused because one leak would then compromise both.
 */
function validateSecret(key, fallbackKey) {
  const raw = String(process.env[key] ?? (fallbackKey ? process.env[fallbackKey] : '') ?? '').trim();
  const label = !process.env[key] && fallbackKey && process.env[fallbackKey] ? fallbackKey : key;
  if (!raw) {
    throw new Error(
      `[env] Missing required environment variable ${key}. Configure ${key} in your root .env file or hosting environment.`,
    );
  }
  if (raw.length < 32) {
    throw new Error(`[env] ${label} must be at least 32 characters long`);
  }
  if (KNOWN_WEAK_SECRETS.has(raw.toLowerCase())) {
    throw new Error(`[env] ${label} uses a documented placeholder value; generate a unique random secret`);
  }
  if (new Set(raw).size < 10) {
    throw new Error(
      `[env] ${label} looks predictable (only ${new Set(raw).size} distinct characters). Generate it with crypto.randomBytes.`,
    );
  }
  return raw;
}

/**
 * Express "trust proxy" value.
 *
 * A number trusts that many reverse-proxy hops; a CIDR list trusts only those
 * addresses. `true` and `0.0.0.0/0` are refused because they let a client pick
 * its own address through X-Forwarded-For. Production must state the value
 * explicitly instead of inheriting a guess.
 */
function validateTrustProxy() {
  const raw = String(process.env.TRUST_PROXY ?? '').trim();

  if (!raw) {
    if (isProduction) {
      throw new Error(
        '[env] TRUST_PROXY must be set in production (use the number of reverse-proxy hops in front of the API, or a comma-separated CIDR list of trusted proxies).',
      );
    }
    return 0;
  }

  const lowered = raw.toLowerCase();
  if (lowered === 'true' || raw === '*' || raw === '0.0.0.0/0' || raw === '::/0') {
    throw new Error('[env] TRUST_PROXY must not trust every address');
  }

  if (/^\d+$/.test(raw)) {
    const hops = Number.parseInt(raw, 10);
    if (hops < 0 || hops > 10) {
      throw new Error(`[env] TRUST_PROXY must be between 0 and 10 hops (got "${raw}")`);
    }
    return hops;
  }

  const entries = raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (entries.length === 0) {
    throw new Error(`[env] TRUST_PROXY must be a hop count or a CIDR list (got "${raw}")`);
  }
  for (const entry of entries) {
    if (!parseIpRule(entry)) {
      throw new Error(`[env] TRUST_PROXY contains an invalid CIDR: "${entry}"`);
    }
    if (entry === '0.0.0.0/0' || entry === '::/0') {
      throw new Error('[env] TRUST_PROXY must not trust every address');
    }
  }
  return entries.join(',');
}

function validatePort(rawValue, key = 'PORT', defaultPort = 5000) {
  const raw = String(rawValue ?? '').trim();
  if (!raw) return defaultPort;
  if (!/^\d+$/.test(raw)) {
    throw new Error(`[env] ${key} must be a valid TCP port number (got "${raw}")`);
  }
  const port = Number.parseInt(raw, 10);
  if (port < 1 || port > 65535) {
    throw new Error(`[env] ${key} must be between 1 and 65535 (got "${raw}")`);
  }
  return port;
}

/** Reads a MongoDB URI parameter without trusting URL parsing alone. */
function mongoParam(uri, name) {
  const fromUrl = (() => {
    try {
      return new URL(uri).searchParams.get(name);
    } catch {
      return null;
    }
  })();
  if (fromUrl !== null) return fromUrl;

  const match = new RegExp(`[?&]${name}=([^&]*)`, 'i').exec(uri);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

const truthy = new Set(['true', '1', 'yes', 'on']);

/**
 * Production database traffic must be encrypted. `mongodb+srv://` enables TLS by
 * default; a plain `mongodb://` URI is accepted only with tls=true/ssl=true.
 * Certificate verification can never be disabled.
 */
function validateMongoUri() {
  const raw = String(process.env.MONGODB_URI ?? '').trim();
  if (!raw) {
    if (isProduction) {
      throw new Error(
        '[env] Missing required environment variable MONGODB_URI. Configure MONGODB_URI in your hosting environment for production.',
      );
    }
    return '';
  }
  if (!/^mongodb(\+srv)?:\/\//i.test(raw)) {
    throw new Error('[env] MONGODB_URI must start with mongodb:// or mongodb+srv://');
  }

  const insecureFlags = ['tlsInsecure', 'tlsAllowInvalidCertificates', 'tlsAllowInvalidHostnames'];
  for (const flag of insecureFlags) {
    const value = mongoParam(raw, flag);
    if (value !== null && truthy.has(String(value).toLowerCase())) {
      throw new Error(`[env] MONGODB_URI must not disable certificate verification (${flag}=${value})`);
    }
  }
  const sslValidate = mongoParam(raw, 'sslValidate');
  if (sslValidate !== null && ['false', '0', 'no', 'off'].includes(String(sslValidate).toLowerCase())) {
    throw new Error('[env] MONGODB_URI must not disable certificate verification (sslValidate=false)');
  }

  if (isProduction) {
    const isSrv = /^mongodb\+srv:\/\//i.test(raw);
    const tlsParam = mongoParam(raw, 'tls') ?? mongoParam(raw, 'ssl');
    const enabled = tlsParam === null ? isSrv : truthy.has(String(tlsParam).toLowerCase());

    if (!enabled) {
      throw new Error(
        '[env] MONGODB_URI must use TLS in production: use mongodb+srv:// or add tls=true to the URI.',
      );
    }
  }

  return raw;
}

export function assertValidSeedAdminCredentials(email, password) {
  const cleanEmail = String(email ?? '').trim();
  const cleanPassword = String(password ?? '');

  if (!cleanEmail) {
    throw new Error(
      '[env] Missing required environment variable ADMIN_EMAIL for initial admin seeding.',
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error(`[env] ADMIN_EMAIL is not a valid email address: "${cleanEmail}"`);
  }
  if (!cleanPassword) {
    throw new Error(
      '[env] Missing required environment variable ADMIN_PASSWORD for initial admin seeding.',
    );
  }
  if (cleanPassword.length < 12) {
    throw new Error('[env] ADMIN_PASSWORD must be at least 12 characters long');
  }
  if (KNOWN_WEAK_PASSWORDS.has(cleanPassword.trim().toLowerCase())) {
    throw new Error('[env] ADMIN_PASSWORD uses a known placeholder; set a real password');
  }
}

const BOOLEAN_VALUES = {
  true: ['true', '1', 'yes', 'on'],
  false: ['false', '0', 'no', 'off'],
};

/** Accepts only the documented boolean spellings; anything else is an error. */
const bool = (key, value, fallback) => {
  if (value === undefined || String(value).trim() === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (BOOLEAN_VALUES.true.includes(normalized)) return true;
  if (BOOLEAN_VALUES.false.includes(normalized)) return false;
  throw new Error(
    `[env] ${key} must be one of true, false, 1, 0, yes, no, on, off (got "${String(value).trim()}")`,
  );
};

/** Whole numbers only: "25abc", "1.5" and "1e3" are rejected, not rounded. */
const boundedInt = (key, value, fallback, min, max) => {
  if (value === undefined || String(value).trim() === '') return fallback;
  const raw = String(value).trim();
  if (!/^-?\d+$/.test(raw)) {
    throw new Error(`[env] ${key} must be a whole number between ${min} and ${max} (got "${raw}")`);
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new Error(`[env] ${key} must be between ${min} and ${max} (got "${raw}")`);
  }
  return parsed;
};

const clientUrlRaw = String(process.env.CLIENT_URL ?? process.env.FRONTEND_URL ?? '').trim();
if (!clientUrlRaw) {
  throw new Error(
    '[env] Missing required environment variable CLIENT_URL (or FRONTEND_URL). Configure CLIENT_URL in your root .env file or hosting environment.',
  );
}
const clientUrl = validateUrlList('CLIENT_URL', clientUrlRaw, { requireOrigin: true });
const adminUrl = validateUrlList('ADMIN_URL', requireEnv('ADMIN_URL'), { requireOrigin: true });
const rawSiteUrl = String(process.env.SITE_URL ?? '').trim();
const siteUrl = rawSiteUrl
  ? new URL(validateUrlList('SITE_URL', rawSiteUrl, { requireOrigin: true }).split(',')[0]).origin
  : new URL(clientUrl.split(',')[0]).origin;

const rawBackendPublicUrl = String(process.env.BACKEND_PUBLIC_URL ?? '').trim();
const backendPublicUrl = rawBackendPublicUrl
  ? new URL(
      validateUrlList('BACKEND_PUBLIC_URL', rawBackendPublicUrl, { requireOrigin: true }).split(',')[0],
    ).origin
  : '';

const sessionSecret = validateSecret('SESSION_SECRET', 'JWT_SECRET');
const cookieSecret = validateSecret('COOKIE_SECRET');
if (sessionSecret === cookieSecret) {
  throw new Error('[env] SESSION_SECRET and COOKIE_SECRET must be different values');
}

const trustProxy = validateTrustProxy();
const mongoUri = validateMongoUri();
const port = validatePort(process.env.PORT, 'PORT', 5000);

const adminEmail = String(process.env.ADMIN_EMAIL ?? '').trim();
const adminPassword = String(process.env.ADMIN_PASSWORD ?? '');
if (adminEmail || adminPassword) {
  if (isProduction) {
    assertValidSeedAdminCredentials(adminEmail, adminPassword);
  } else if (adminEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    throw new Error(`[env] ADMIN_EMAIL is not a valid email address: "${adminEmail}"`);
  }
}

/**
 * Backend configuration. Secrets stay in this object and are never placed in
 * `publicEnv`, returned by an endpoint, or logged.
 */
export const env = {
  nodeEnv,
  isProduction,
  port,
  trustProxy,
  mongoUri,
  /** Production connections must use TLS; database.js enforces and verifies it. */
  mongoTlsRequired: isProduction,
  clientUrl,
  adminUrl,
  siteUrl,
  backendPublicUrl,
  sessionSecret,
  cookieSecret,
  admin: {
    name: String(process.env.ADMIN_NAME ?? 'FUTURE XY Admin').trim() || 'FUTURE XY Admin',
    email: adminEmail,
    password: adminPassword,
  },
  email: {
    host: String(process.env.SMTP_HOST ?? process.env.EMAIL_HOST ?? '').trim(),
    port: validatePort(process.env.SMTP_PORT ?? process.env.EMAIL_PORT, 'SMTP_PORT', 587),
    secure: bool(
      'SMTP_SECURE',
      process.env.SMTP_SECURE,
      Number.parseInt(process.env.SMTP_PORT ?? process.env.EMAIL_PORT ?? '587', 10) === 465,
    ),
    user: String(process.env.SMTP_USER ?? process.env.EMAIL_USER ?? '').trim(),
    password: String(process.env.SMTP_PASS ?? process.env.EMAIL_PASSWORD ?? ''),
    fromName: String(process.env.MAIL_FROM_NAME ?? 'FUTURE XY').trim() || 'FUTURE XY',
    fromAddress: String(process.env.MAIL_FROM_ADDRESS ?? process.env.EMAIL_FROM ?? '').trim(),
    adminNotification: String(
      process.env.ADMIN_NOTIFICATION_EMAIL ?? process.env.EMAIL_TO ?? '',
    ).trim(),
  },
  newsletter: {
    verificationHours: boundedInt(
      'NEWSLETTER_VERIFICATION_HOURS',
      process.env.NEWSLETTER_VERIFICATION_HOURS,
      24,
      1,
      168,
    ),
    batchSize: boundedInt('NEWSLETTER_BATCH_SIZE', process.env.NEWSLETTER_BATCH_SIZE, 25, 1, 100),
    sendDelayMs: boundedInt('NEWSLETTER_SEND_DELAY_MS', process.env.NEWSLETTER_SEND_DELAY_MS, 250, 0, 5000),
  },
  cloudinary: {
    cloudName: String(process.env.CLOUDINARY_CLOUD_NAME ?? '').trim(),
    apiKey: String(process.env.CLOUDINARY_API_KEY ?? '').trim(),
    apiSecret: String(process.env.CLOUDINARY_API_SECRET ?? ''),
  },
  sessionCookieName: 'fxy_session',
  sessionMaxAgeMs: 8 * 60 * 60 * 1000,
  /** Pinned into every JWT so a token minted for another service is rejected. */
  jwtIssuer: 'future-xy',
  jwtAudience: 'future-xy-admin',
  /**
   * Starting values for the analytics settings document. An owner can change
   * them in the dashboard afterwards; these only seed a fresh database.
   */
  analytics: {
    enabled: bool('ANALYTICS_ENABLED', process.env.ANALYTICS_ENABLED, true),
    consentRequired: bool('ANALYTICS_CONSENT_REQUIRED', process.env.ANALYTICS_CONSENT_REQUIRED, true),
    sessionTimeoutMinutes: boundedInt(
      'ANALYTICS_SESSION_TIMEOUT_MINUTES',
      process.env.ANALYTICS_SESSION_TIMEOUT_MINUTES,
      30,
      5,
      240,
    ),
    rawRetentionDays: boundedInt(
      'ANALYTICS_RAW_RETENTION_DAYS',
      process.env.ANALYTICS_RAW_RETENTION_DAYS,
      90,
      7,
      365,
    ),
    ipRetentionDays: boundedInt(
      'ANALYTICS_IP_RETENTION_DAYS',
      process.env.ANALYTICS_IP_RETENTION_DAYS,
      30,
      1,
      365,
    ),
    // Coarse geography comes from CDN headers (Cloudflare/Vercel), never from a
    // third-party lookup service that would receive visitor IPs.
    geoHeaders: bool('ANALYTICS_GEO_HEADERS', process.env.ANALYTICS_GEO_HEADERS, true),
  },
};

/**
 * Values that are safe to expose to a browser build or a diagnostics endpoint.
 * Everything else (secrets, database URI, SMTP password, Cloudinary secret,
 * admin password) is deliberately absent.
 */
export const publicEnv = Object.freeze({
  nodeEnv: env.nodeEnv,
  isProduction: env.isProduction,
  siteUrl: env.siteUrl,
  clientUrl: env.clientUrl,
  adminUrl: env.adminUrl,
  backendPublicUrl: env.backendPublicUrl,
  sessionCookieName: env.sessionCookieName,
});

// If a module accidentally serialises the config, only public values are emitted.
Object.defineProperty(env, 'toJSON', {
  value: () => publicEnv,
  enumerable: false,
});

if (env.email.host && !env.email.fromAddress) {
  throw new Error('[env] MAIL_FROM_ADDRESS is required when SMTP_HOST is set');
}
if (env.email.host && env.email.user && !env.email.password) {
  throw new Error('[env] SMTP_PASS is required when SMTP_USER is set');
}

const LOOPBACK_ORIGINS = new Set(['localhost', '127.0.0.1', '::1']);

/**
 * Browsers treat http://localhost:5174 and http://127.0.0.1:5174 as different
 * origins, and Vite dev servers bind to 127.0.0.1. In development both
 * spellings are accepted. Production never expands an origin: the allowlist is
 * exactly what was configured, and local addresses were already rejected.
 */
function expandOrigin(value) {
  const origin = value.replace(/\/+$/, '');
  if (!origin) return [];

  let url;
  try {
    url = new URL(origin);
  } catch {
    return [origin];
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  if (!LOOPBACK_ORIGINS.has(hostname)) return [url.origin];
  if (isProduction) {
    throw new Error(`[env] A local origin ("${origin}") cannot be allowed in production`);
  }

  const portSuffix = url.port ? `:${url.port}` : '';
  return [`${url.protocol}//localhost${portSuffix}`, `${url.protocol}//127.0.0.1${portSuffix}`];
}

export const allowedOrigins = [
  ...new Set(
    [env.clientUrl, env.adminUrl]
      .flatMap((value) => value.split(','))
      .map((value) => value.trim())
      .filter(Boolean)
      .flatMap(expandOrigin),
  ),
];
