import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(here, '../..');
const repoRoot = path.resolve(backendRoot, '..');

// One .env at the repository root; a backend/.env may override it locally.
dotenv.config({ path: path.join(repoRoot, '.env') });
dotenv.config({ path: path.join(backendRoot, '.env'), override: true });

const nodeEnv = process.env.NODE_ENV ?? 'development';
const isProduction = nodeEnv === 'production';

const required = (key, fallback) => {
  const value = process.env[key] ?? fallback;
  if (isProduction && (!value || value.trim() === '')) {
    throw new Error(`[env] ${key} is required in production`);
  }
  return value ?? '';
};

/**
 * Values that appear in the repository or its documentation. They must never be
 * accepted in production: a known session secret makes every admin cookie
 * forgeable, which is a complete authentication bypass.
 */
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

function assertProductionSecret(name, value) {
  if (!isProduction) return;
  if (!value || value.trim() === '') {
    throw new Error(`[env] ${name} is required in production`);
  }
  if (value.length < 32) {
    throw new Error(`[env] ${name} must be at least 32 characters in production`);
  }
  if (KNOWN_WEAK_SECRETS.has(value.trim().toLowerCase())) {
    throw new Error(`[env] ${name} still uses the documented placeholder value`);
  }
}

assertProductionSecret('SESSION_SECRET', required('SESSION_SECRET', 'dev-only-session-secret-change-me'));
assertProductionSecret('COOKIE_SECRET', required('COOKIE_SECRET', 'dev-only-cookie-secret-change-me'));

// A known or short seed password must never reach a production database.
const seedPassword = process.env.ADMIN_PASSWORD ?? '';
if (isProduction && seedPassword.length < 12) {
  throw new Error('[env] ADMIN_PASSWORD must be at least 12 characters in production');
}
if (isProduction && KNOWN_WEAK_PASSWORDS.has(seedPassword.trim().toLowerCase())) {
  throw new Error('[env] ADMIN_PASSWORD is a known placeholder; set a real password');
}

const trustProxyHops = Number.parseInt(process.env.TRUST_PROXY ?? '', 10);

const bool = (value, fallback) => {
  if (value === undefined || value === '') return fallback;
  return !['0', 'false', 'no', 'off'].includes(String(value).trim().toLowerCase());
};

const boundedInt = (value, fallback, min, max) => {
  const parsed = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
};

export const env = {
  nodeEnv,
  isProduction,
  // An empty PORT variable must not become port 0.
  port: Number.parseInt(process.env.PORT ?? '', 10) || 5000,
  // Reverse-proxy hops in front of Express (req.ip and rate-limit keys rely on it).
  trustProxy: Number.isFinite(trustProxyHops) ? trustProxyHops : 1,
  mongoUri: process.env.MONGODB_URI ?? '',
  clientUrl: required('CLIENT_URL', 'http://localhost:5173'),
  adminUrl: required('ADMIN_URL', 'http://localhost:5174'),
  siteUrl: process.env.SITE_URL ?? 'https://futurexy.com.et',
  sessionSecret: required('SESSION_SECRET', 'dev-only-session-secret-change-me'),
  cookieSecret: required('COOKIE_SECRET', 'dev-only-cookie-secret-change-me'),
  admin: {
    name: process.env.ADMIN_NAME ?? 'FUTURE XY Admin',
    // Production must supply real values; development keeps the documented seed account.
    email: required('ADMIN_EMAIL', isProduction ? '' : 'admin@future-xy.local'),
    password: required('ADMIN_PASSWORD', isProduction ? '' : 'change-me-please'),
  },
  email: {
    host: process.env.EMAIL_HOST ?? '',
    port: Number(process.env.EMAIL_PORT ?? 587),
    user: process.env.EMAIL_USER ?? '',
    password: process.env.EMAIL_PASSWORD ?? '',
    to: process.env.EMAIL_TO ?? '',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? '',
    apiKey: process.env.CLOUDINARY_API_KEY ?? '',
    apiSecret: process.env.CLOUDINARY_API_SECRET ?? '',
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

// A production database must not be reachable over a plaintext connection.
if (isProduction && /^(mongodb):\/\//i.test(process.env.MONGODB_URI ?? '')) {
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
  if (!LOOPBACK_HOSTS.has(hostname)) return [origin];

  const port = url.port ? `:${url.port}` : '';
  return [`${url.protocol}//localhost${port}`, `${url.protocol}//127.0.0.1${port}`];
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
