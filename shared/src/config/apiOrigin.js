/**
 * API origin rules for the browser builds.
 *
 * One module decides which backend the frontends call, so the site, the admin
 * dashboard and the Vite build step cannot disagree. The module is pure: it
 * takes plain strings and returns plain strings, so Node tests can cover it.
 */

/** The real production API. Used when no VITE_API_URL is set at build time. */
export const PRODUCTION_API_ORIGIN = 'https://future-xy.app.aletcloud.com';

/** Accepted build-time names, in order of precedence. */
export const API_ORIGIN_ENV_NAMES = ['VITE_API_URL', 'VITE_API_BASE_URL', 'VITEAPIURL'];

/** Loopback names. A production build must never call these. */
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1']);

/** Vite dev-server ports. A production build must never call these. */
const DEV_SERVER_PORTS = new Set(['5173', '5174']);

const isLocalHostname = (hostname) => {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  return LOCAL_HOSTNAMES.has(host) || host.endsWith('.localhost') || host.endsWith('.local');
};

/** Parse one value and return its origin. Throw a clear [env] error otherwise. */
export function normalizeApiOrigin(rawValue, name = 'VITE_API_URL') {
  const value = String(rawValue ?? '').trim().replace(/\/+$/, '');
  if (!value) return '';

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`[env] ${name} must be a valid http:// or https:// URL (got "${value}")`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`[env] ${name} must use http:// or https:// (got "${value}")`);
  }

  return parsed.origin;
}

/**
 * Return the reason a value cannot be a production API origin, or an empty
 * string when the value is safe.
 */
export function productionOriginProblem(rawValue, name = 'VITE_API_URL') {
  const value = String(rawValue ?? '').trim();
  if (!value) return `${name} is missing. Set it to the deployed backend origin.`;

  let parsed;
  try {
    parsed = new URL(value.replace(/\/+$/, ''));
  } catch {
    return `${name} must be a valid http:// or https:// URL (got "${value}")`;
  }

  if (parsed.protocol !== 'https:') {
    return `${name} must use https:// in production (got "${value}")`;
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();

  if (isLocalHostname(host)) {
    return `${name} must not be a local address in production (got "${value}")`;
  }

  if (parsed.pathname !== '/' || parsed.search || parsed.hash) {
    return `${name} must be a bare origin such as https://api.example.com (got "${value}")`;
  }

  const port = parsed.port || '443';
  if (DEV_SERVER_PORTS.has(port)) {
    return `${name} must not point at the Vite dev server port ${port} (got "${value}")`;
  }

  return '';
}

/**
 * Pick the API origin for the current build.
 *
 * - Development: an empty value keeps the relative `/api/v1` path, which the
 *   Vite dev proxy forwards to the local backend.
 * - Production: a configured value must be a public HTTPS origin. When it is
 *   missing, the real production API origin is used. Only when that fallback
 *   is also empty does the build fail, so a deploy can never guess localhost.
 */
export function resolveApiOrigin({ configured = '', isProduction = false, fallback = PRODUCTION_API_ORIGIN } = {}) {
  const raw = String(configured ?? '').trim();

  if (!isProduction) {
    return normalizeApiOrigin(raw);
  }

  const name = 'VITE_API_URL';
  const value = raw || String(fallback ?? '').trim();
  const problem = productionOriginProblem(value, name);
  if (problem) {
    throw new Error(`[env] ${problem}`);
  }

  return normalizeApiOrigin(value, name);
}

/**
 * Build-time guard. Read the first configured name from an env object (the
 * result of Vite `loadEnv` or `process.env`) and return the production origin.
 * An invalid, local or HTTP value throws, so the build stops before a bad URL
 * reaches a bundle.
 */
export function assertProductionApiOrigin(rawEnv = {}, { fallback = PRODUCTION_API_ORIGIN } = {}) {
  const env = rawEnv || {};
  const configured = API_ORIGIN_ENV_NAMES.map((key) => String(env[key] ?? '').trim()).find(Boolean) ?? '';

  return resolveApiOrigin({ configured, isProduction: true, fallback });
}
