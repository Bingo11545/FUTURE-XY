/**
 * Pure sitemap helpers. No Express, no database, no environment access, so the
 * rules below can be tested directly.
 *
 * Rules enforced here:
 * - Only the canonical site origin is used for <loc> values.
 * - Slugs are validated before they become paths (no traversal, no encoding
 *   tricks, no query strings or fragments).
 * - XML values are escaped and invalid XML 1.0 control characters are removed.
 * - Dates are accepted only when they are real, in range and not in the future.
 * - Sitemap protocol limits (50,000 URLs, 50 MB uncompressed) are enforced.
 */

export const CANONICAL_SITE_ORIGIN = 'https://futurexy.com.et';
export const MAX_URLS_PER_SITEMAP = 50_000;
export const MAX_SITEMAP_BYTES = 50 * 1024 * 1024;

const MAX_SLUG_LENGTH = 80;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Hosts that may appear in a sitemap. Preview and unrelated hosts never may. */
const APPROVED_SITE_HOSTS = new Set(['futurexy.com.et', 'www.futurexy.com.et']);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

const CHANGEFREQ_VALUES = new Set([
  'always',
  'hourly',
  'daily',
  'weekly',
  'monthly',
  'yearly',
  'never',
]);

const PRIORITY_PATTERN = /^(?:0(?:\.\d)?|1(?:\.0)?)$/;

// XML 1.0 forbids most C0 controls and the two non-characters below.
const INVALID_XML_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

/** Lowercase, trim and validate a slug. Returns null when it is not safe. */
export function normalizeSlug(value) {
  if (typeof value !== 'string') return null;
  const slug = value.trim().toLowerCase();
  if (!slug || slug.length > MAX_SLUG_LENGTH) return null;
  if (!SLUG_PATTERN.test(slug)) return null;
  return slug;
}

/** Parses an origin value, rejecting credentials, paths, queries and fragments. */
export function parseOrigin(raw) {
  const value = String(raw ?? '').trim();
  if (!value) return null;

  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.username || url.password) return null;
  if (url.pathname !== '/' || url.search || url.hash) return null;

  return url;
}

const bareHost = (hostname) => String(hostname ?? '').replace(/^\[|\]$/g, '').toLowerCase();

/**
 * Chooses the origin used in every <loc>.
 *
 * - Approved production host over HTTPS resolves to the canonical apex origin.
 * - Development may use a loopback origin for local testing.
 * - Anything else (preview deployment, localhost in production, malformed value,
 *   unapproved host) resolves to the canonical origin. This function never
 *   throws and never reads the request Host header.
 */
export function resolveSitemapOrigin({ siteUrl, clientUrl, isProduction = true } = {}) {
  const candidates = [siteUrl, ...String(clientUrl ?? '').split(',')]
    .map(parseOrigin)
    .filter(Boolean);

  for (const url of candidates) {
    if (url.protocol === 'https:' && APPROVED_SITE_HOSTS.has(bareHost(url.hostname))) {
      // www and the apex both normalise to the canonical apex origin.
      return CANONICAL_SITE_ORIGIN;
    }
  }

  if (!isProduction) {
    for (const url of candidates) {
      if (LOCAL_HOSTS.has(bareHost(url.hostname))) return url.origin;
    }
  }

  return CANONICAL_SITE_ORIGIN;
}

/** A public origin that can host child sitemaps (used for a sitemap index). */
export function parsePublicOrigin(raw) {
  const url = parseOrigin(raw);
  if (!url || url.protocol !== 'https:') return null;
  if (LOCAL_HOSTS.has(bareHost(url.hostname))) return null;
  return url.origin;
}

/**
 * Returns a YYYY-MM-DD date or an empty string. Invalid, impossible, ancient or
 * future dates are dropped instead of producing an invalid <lastmod>.
 */
export function normalizeLastmod(value, { now = Date.now() } = {}) {
  if (value === null || value === undefined || value === '') return '';

  const date = value instanceof Date ? value : new Date(value);
  const time = date.getTime();
  if (!Number.isFinite(time)) return '';

  // Guard against a timestamp far beyond a plausible content date.
  if (date.getUTCFullYear() < 2000) return '';
  if (time > now + 24 * 60 * 60 * 1000) return '';

  return date.toISOString().slice(0, 10);
}

/** Removes characters XML 1.0 forbids, then escapes the five special ones. */
export function escapeXml(value) {
  return String(value ?? '')
    .replace(INVALID_XML_CHARS, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function hasInvalidXmlChars(value) {
  INVALID_XML_CHARS.lastIndex = 0;
  return INVALID_XML_CHARS.test(String(value ?? ''));
}

/**
 * Builds an absolute <loc> under the given origin. Returns null when the path
 * would escape the origin, carry a query or fragment, or repeat slashes.
 */
export function buildLoc(origin, path) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return null;

  let url;
  try {
    url = new URL(path, origin);
  } catch {
    return null;
  }

  if (url.origin !== origin) return null;
  if (url.search || url.hash) return null;
  if (url.pathname.includes('//')) return null;

  const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : '/';
  return `${origin}${pathname}`;
}

const productPath = (slug) => `/products/${slug}`;
const servicePath = (slug) => `/services/${slug}`;
const projectPath = (slug) => `/projects/${slug}`;

/**
 * Builds the ordered, de-duplicated entry list.
 *
 * Static pages carry no <lastmod>: their content is not versioned per file in
 * this application, so any date would be invented. Service and project pages use
 * the catalog and also carry no date. Products use the stored updatedAt.
 */
export function buildSitemapEntries({
  origin = CANONICAL_SITE_ORIGIN,
  staticPages = [],
  serviceSlugs = [],
  projectSlugs = [],
  products = [],
  now = Date.now(),
} = {}) {
  const entries = [];
  const seen = new Set();
  const rejected = { services: 0, projects: 0, products: 0 };

  const add = (path, extra = {}) => {
    const loc = buildLoc(origin, path);
    if (!loc || seen.has(loc)) return false;
    seen.add(loc);
    entries.push({ loc, ...extra });
    return true;
  };

  for (const page of staticPages) {
    if (!page || typeof page.path !== 'string') continue;
    const changefreq = CHANGEFREQ_VALUES.has(page.changefreq) ? page.changefreq : undefined;
    const priority = PRIORITY_PATTERN.test(String(page.priority ?? '')) ? page.priority : undefined;
    add(page.path, { changefreq, priority });
  }

  for (const raw of serviceSlugs) {
    const slug = normalizeSlug(raw);
    if (!slug) {
      rejected.services += 1;
      continue;
    }
    add(servicePath(slug), { changefreq: 'monthly', priority: '0.9' });
  }

  for (const raw of projectSlugs) {
    const slug = normalizeSlug(raw);
    if (!slug) {
      rejected.projects += 1;
      continue;
    }
    add(projectPath(slug), { changefreq: 'monthly', priority: '0.7' });
  }

  for (const product of products) {
    const slug = normalizeSlug(product?.slug);
    if (!slug) {
      rejected.products += 1;
      continue;
    }
    const lastmod = normalizeLastmod(product?.updatedAt, { now });
    add(productPath(slug), { lastmod, changefreq: 'weekly', priority: '0.7' });
  }

  return { entries, rejected };
}

export function renderUrlSet(entries) {
  if (!Array.isArray(entries)) throw new TypeError('Sitemap entries must be an array');
  if (entries.length > MAX_URLS_PER_SITEMAP) {
    throw new RangeError(`Sitemap exceeds ${MAX_URLS_PER_SITEMAP} URLs`);
  }

  const body = entries
    .map((entry) => {
      const lines = ['  <url>', `    <loc>${escapeXml(entry.loc)}</loc>`];
      if (entry.lastmod) lines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
      if (entry.changefreq) lines.push(`    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`);
      if (entry.priority) lines.push(`    <priority>${escapeXml(entry.priority)}</priority>`);
      lines.push('  </url>');
      return lines.join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;

  if (Buffer.byteLength(xml, 'utf8') >= MAX_SITEMAP_BYTES) {
    throw new RangeError('Sitemap exceeds the 50 MB uncompressed limit');
  }

  return xml;
}

export function renderSitemapIndex(baseOrigin, pageUrls) {
  const origin = parsePublicOrigin(baseOrigin);
  if (!origin) throw new TypeError('Sitemap index needs a public HTTPS origin');

  const seen = new Set();
  const locs = pageUrls
    .map((pageUrl) => buildLoc(origin, pageUrl))
    .filter((loc) => {
      if (!loc || seen.has(loc)) return false;
      seen.add(loc);
      return true;
    });

  if (locs.length === 0) throw new TypeError('Sitemap index needs at least one child sitemap');
  if (locs.length > MAX_URLS_PER_SITEMAP) throw new RangeError('Sitemap index is too large');

  const body = locs
    .map((loc) => `  <sitemap>\n    <loc>${escapeXml(loc)}</loc>\n  </sitemap>`)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

/**
 * Decides whether the catalog fits one sitemap or needs an index.
 * `fixedCount` is the number of static, service and project URLs.
 */
export function planSitemapPagination({ fixedCount = 0, productCount = 0 } = {}) {
  const fixed = Math.min(Math.max(0, fixedCount), MAX_URLS_PER_SITEMAP);
  const products = Math.max(0, productCount);
  const total = fixed + products;

  if (total <= MAX_URLS_PER_SITEMAP) {
    return { mode: 'urlset', pages: 1, total, firstPageProductSlots: products };
  }

  const firstPageProductSlots = Math.max(0, MAX_URLS_PER_SITEMAP - fixed);
  const remaining = Math.max(0, products - firstPageProductSlots);
  const pages = 1 + Math.ceil(remaining / MAX_URLS_PER_SITEMAP);

  return { mode: 'index', pages, total, firstPageProductSlots };
}

/** Product query window for one page of the paginated sitemap. */
export function productRangeForPage(page, { fixedCount = 0, productCount = 0 } = {}) {
  const plan = planSitemapPagination({ fixedCount, productCount });
  if (!Number.isInteger(page) || page < 1 || page > plan.pages) return null;

  if (plan.mode === 'urlset') {
    return { skip: 0, limit: productCount };
  }

  if (page === 1) {
    return { skip: 0, limit: plan.firstPageProductSlots };
  }

  return {
    skip: plan.firstPageProductSlots + (page - 2) * MAX_URLS_PER_SITEMAP,
    limit: MAX_URLS_PER_SITEMAP,
  };
}
