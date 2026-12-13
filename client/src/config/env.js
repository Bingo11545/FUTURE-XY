import { resolveApiOrigin } from '@futurexy/shared/config';

function normalizeHttpOrigin(rawValue, name) {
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

const rawApiUrl =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITEAPIURL;

let apiOrigin;
try {
  apiOrigin = resolveApiOrigin({
    configured: rawApiUrl,
    isProduction: Boolean(import.meta.env.PROD),
  });
} catch (error) {
  // A bad value must stop the app here instead of sending requests to it.
  console.error('[env] Site API configuration error:', error.message);
  throw error;
}

if (import.meta.env.PROD && !String(rawApiUrl ?? '').trim()) {
  console.warn(
    `[env] VITE_API_URL is not set. The site will use the production backend ${apiOrigin}.`,
  );
}

const configuredSiteUrl = normalizeHttpOrigin(import.meta.env.VITE_SITE_URL, 'VITE_SITE_URL');

// A production build always canonicalises to the public site. Without this, a
// Vercel preview deployment would publish its own host as the canonical URL.
const PRODUCTION_SITE_ORIGIN = 'https://futurexy.com.et';

const runtimeOrigin =
  typeof window !== 'undefined' ? window.location.origin : '';

export const clientEnv = {
  apiOrigin,
  apiBaseUrl: `${apiOrigin}/api/v1`,
  siteUrl: configuredSiteUrl || (import.meta.env.PROD ? PRODUCTION_SITE_ORIGIN : runtimeOrigin),
  analyticsDev: import.meta.env.VITE_ANALYTICS_DEV === 'true',
  isDev: Boolean(import.meta.env.DEV),
};
