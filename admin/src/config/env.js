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
  import.meta.env.VITEAPIURL ||
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL;
const apiOrigin = normalizeHttpOrigin(
  rawApiUrl,
  import.meta.env.VITEAPIURL
    ? 'VITEAPIURL'
    : import.meta.env.VITE_API_URL
      ? 'VITE_API_URL'
      : 'VITE_API_BASE_URL',
);
const siteUrl = normalizeHttpOrigin(import.meta.env.VITE_SITE_URL, 'VITE_SITE_URL');

export const adminEnv = {
  apiOrigin,
  apiBaseUrl: `${apiOrigin}/api/v1`,
  siteUrl,
};
