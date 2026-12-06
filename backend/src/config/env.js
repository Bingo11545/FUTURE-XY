import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(here, '../..');
const repoRoot = path.resolve(backendRoot, '..');

// One .env at the repository root; a backend/.env may override it locally.
dotenv.config({ path: path.join(repoRoot, '.env') });
dotenv.config({ path: path.join(backendRoot, '.env'), override: true });

const VALID_NODE_ENVS = new Set(['development', 'production', 'test']);
const nodeEnv = (process.env.NODE_ENV ?? 'development').trim();
if (!VALID_NODE_ENVS.has(nodeEnv)) {
  throw new Error(`[env] NODE_ENV must be one of development, production, test (got "${nodeEnv}")`);
}
const isProduction = nodeEnv === 'production';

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

function validateUrlList(key, rawValue) {
  const parts = String(rawValue)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    throw new Error(`[env] ${key} must contain at least one valid http:// or https:// URL`);
  }

  for (const item of parts) {
    let parsed;
    try {
      parsed = new URL(item);
    } catch {
      throw new Error(`[env] ${key} contains an invalid URL: "${item}"`);
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error(`[env] ${key} URL must use http:// or https:// (got "${item}")`);
    }
  }

  return parts.join(',');
}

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
  return raw;
}

function validateTrustProxy() {
  const raw = String(process.env.TRUST_PROXY ?? '').trim();
  if (!raw) {
    // Hosting platforms sit behind a reverse proxy; default to one hop.
    return 1;
  }
  if (!/^\d+$/.test(raw)) {
    throw new Error(`[env] TRUST_PROXY must be a non-negative integer (got "${raw}")`);
  }
  const hops = Number.parseInt(raw, 10);
  if (hops < 0 || hops > 10) {
    throw new Error(`[env] TRUST_PROXY must be between 0 and 10 (got "${raw}")`);
  }
  return hops;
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

const bool = (value, fallback) => {
  if (value === undefined || value === '') return fallback;
  return !['0', 'false', 'no', 'off'].includes(String(value).trim().toLowerCase());
};

const boundedInt = (value, fallback, min, max) => {
  const parsed = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
};

const clientUrlRaw = String(process.env.CLIENT_URL ?? process.env.FRONTEND_URL ?? '').trim();
if (!clientUrlRaw) {
  throw new Error(
    '[env] Missing required environment variable CLIENT_URL (or FRONTEND_URL). Configure CLIENT_URL in your root .env file or hosting environment.',
  );
}
const clientUrl = validateUrlList('CLIENT_URL', clientUrlRaw);
const adminUrl = validateUrlList('ADMIN_URL', requireEnv('ADMIN_URL'));
const rawSiteUrl = String(process.env.SITE_URL ?? '').trim();
const siteUrl = rawSiteUrl
  ? new URL(validateUrlList('SITE_URL', rawSiteUrl).split(',')[0]).origin
  : new URL(clientUrl.split(',')[0]).origin;
const sessionSecret = validateSecret('SESSION_SECRET', 'JWT_SECRET');
const cookieSecret = validateSecret('COOKIE_SECRET');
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

export const env = {
  nodeEnv,
  isProduction,
  port,
  trustProxy,
  mongoUri,
  clientUrl,
  adminUrl,
  siteUrl,
  backendPublicUrl: String(process.env.BACKEND_PUBLIC_URL ?? '').trim(),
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
    verificationHours: boundedInt(process.env.NEWSLETTER_VERIFICATION_HOURS, 24, 1, 168),
    batchSize: boundedInt(process.env.NEWSLETTER_BATCH_SIZE, 25, 1, 100),
    sendDelayMs: boundedInt(process.env.NEWSLETTER_SEND_DELAY_MS, 250, 0, 5000),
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
    enabled: bool(process.env.ANALYTICS_ENABLED, true),
    consentRequired: bool(process.env.ANALYTICS_CONSENT_REQUIRED, true),
    sessionTimeoutMinutes: boundedInt(process.env.ANALYTICS_SESSION_TIMEOUT_MINUTES, 30, 5, 240),
    rawRetentionDays: boundedInt(process.env.ANALYTICS_RAW_RETENTION_DAYS, 90, 7, 365),
    ipRetentionDays: boundedInt(process.env.ANALYTICS_IP_RETENTION_DAYS, 30, 1, 365),
    // Coarse geography comes from CDN headers (Cloudflare/Vercel), never from a
    // third-party lookup service that would receive visitor IPs.
    geoHeaders: bool(process.env.ANALYTICS_GEO_HEADERS, true),
  },
};

if (env.email.host && !env.email.fromAddress) {
  throw new Error('[env] MAIL_FROM_ADDRESS is required when SMTP_HOST is set');
}
if (env.email.host && env.email.user && !env.email.password) {
  throw new Error('[env] SMTP_PASS is required when SMTP_USER is set');
}

// A production database must not be reachable over a plaintext connection.
if (isProduction && /^(mongodb):\/\//i.test(mongoUri)) {
  console.warn('[env] MONGODB_URI uses plain mongodb:// — use mongodb+srv:// or add tls=true');
}

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

/**
 * Browsers treat http://localhost:5174 and http://127.0.0.1:5174 as different
 * origins, and Vite dev servers bind to 127.0.0.1. Expand loopback origins so
 * either spelling is accepted instead of failing with "Not allowed by CORS".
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
  if (!LOOPBACK_HOSTS.has(hostname)) return [url.origin];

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
