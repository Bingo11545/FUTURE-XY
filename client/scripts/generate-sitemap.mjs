#!/usr/bin/env node
/**
 * Generates `client/public/sitemap.xml` (plus split `sitemap-*.xml` files when
 * scaling past `SITEMAP_INDEX_THRESHOLD`) and `client/public/robots.txt`.
 *
 * Sources of truth:
 * - Static public routes matching `client/src/app/router.jsx`
 * - Services from `client/src/data/services.js`
 * - Portfolio case studies from `client/src/data/projects.js`
 * - Published digital products from `GET /products` (falls back to seeded catalog)
 *
 * Environment:
 *   SITE_URL / VITE_SITE_URL       Canonical HTTPS origin (or VERCEL_PROJECT_PRODUCTION_URL on Vercel)
 *   PRODUCTS_API / VITE_API_URL    Backend API origin for published products
 *   SITEMAP_INDEX_THRESHOLD        URL threshold for switching to sitemap index (default 1000)
 *   SITEMAP_MODE                   Set "index" to force <sitemapindex> output
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { readdir, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { services } from '../src/data/services.js';
import { projects } from '../src/data/projects.js';

const MAX_SITEMAP_URLS = 50_000;
const MAX_SITEMAP_BYTES = 50 * 1024 * 1024;
const DEFAULT_INDEX_THRESHOLD = 1000;
const BLOCKED_PREFIXES = ['/admin', '/dashboard', '/api', '/login', '/register', '/private', '/auth', '/404'];

const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const repoRoot = fileURLToPath(new URL('../../', import.meta.url));

function readEnvValue(key) {
  if (process.env[key]) return process.env[key];
  const envPath = `${repoRoot}.env`;
  if (!existsSync(envPath)) return '';

  try {
    const content = readFileSync(envPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      if (trimmed.slice(0, eq).trim() === key) {
        return trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
      }
    }
  } catch {
    return '';
  }
  return '';
}

function isDisallowedHost(hostname) {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.localhost') ||
    host.endsWith('.internal') ||
    host.endsWith('.vercel.app') ||
    host.startsWith('staging.') ||
    host.startsWith('dev.')
  );
}

export function resolveSiteUrl(rawCandidate) {
  const vercelProdHost = readEnvValue('VERCEL_PROJECT_PRODUCTION_URL').trim();
  const candidate = String(
    rawCandidate ??
      (readEnvValue('SITE_URL') ||
        readEnvValue('VITE_SITE_URL') ||
        (vercelProdHost ? `https://${vercelProdHost}` : '')),
  ).trim();

  if (!candidate) {
    throw new Error(
      '[sitemap] Missing SITE_URL or VITE_SITE_URL. Set SITE_URL in .env or your Vercel environment variables.',
    );
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(`[sitemap] Invalid SITE_URL "${candidate}". Provide a valid HTTPS origin.`);
  }

  if (isDisallowedHost(parsed.hostname)) {
    throw new Error(
      `[sitemap] Refusing non-production SITE_URL "${candidate}". Configure your production HTTPS domain in SITE_URL.`,
    );
  }

  parsed.protocol = 'https:';
  return parsed.origin;
}

function resolveApiUrl() {
  const explicit = readEnvValue('PRODUCTS_API').trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  const viteApi = (readEnvValue('VITE_API_URL') || readEnvValue('VITE_API_BASE_URL')).trim();
  if (viteApi) return `${viteApi.replace(/\/+$/, '')}/api/v1`;
  return '';
}

function gitLastMod(relativePath) {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', relativePath], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {
    /* git history unavailable */
  }
  return '';
}

function normalizePath(rawPath) {
  const clean = `/${String(rawPath ?? '').replace(/^\/+/, '').replace(/\/{2,}/g, '/')}`;
  return clean.length > 1 ? clean.replace(/\/+$/, '') : '/';
}

function isBlockedPath(pathname) {
  const lower = pathname.toLowerCase();
  return BLOCKED_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`));
}

function formatDate(value) {
  if (!value) return '';
  const iso = new Date(value);
  if (Number.isNaN(iso.getTime())) return '';
  return iso.toISOString().slice(0, 10);
}

async function publishedProducts(seedModDate) {
  const apiUrl = resolveApiUrl();
  if (apiUrl) {
    try {
      const items = [];
      let page = 1;
      let totalPages = 1;

      while (page <= totalPages && page <= 20) {
        const response = await fetch(`${apiUrl}/products?limit=200&page=${page}`, {
          signal: AbortSignal.timeout(5000),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        const batch = (payload.data ?? []).filter(
          (product) => product?.slug && (product.status === undefined || product.status === 'published'),
        );
        items.push(
          ...batch.map((product) => ({
            slug: String(product.slug).trim(),
            lastmod: formatDate(product.updatedAt),
          })),
        );
        totalPages = payload.pagination?.totalPages ?? 1;
        page += 1;
      }

      if (items.length > 0) {
        console.log(`[sitemap] ${items.length} published products read from ${apiUrl}`);
        return items;
      }
      console.warn(`[sitemap] ${apiUrl} returned no published products; falling back to seeded catalog`);
    } catch (error) {
      console.warn(`[sitemap] API unavailable (${error.message}); using seeded product slugs`);
    }
  } else {
    console.warn('[sitemap] PRODUCTS_API / VITE_API_URL not set; using seeded product slugs');
  }

  const { productsSeed } = await import('../../backend/src/db/seedData.js');
  return productsSeed
    .filter((product) => product?.slug && (product.status === undefined || product.status === 'published'))
    .map((product) => ({
      slug: product.slug,
      lastmod: seedModDate,
    }));
}

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

function renderUrlSet(siteUrl, entries) {
  if (entries.length > MAX_SITEMAP_URLS) {
    throw new Error(`Sitemap exceeds Google limit of ${MAX_SITEMAP_URLS} URLs (${entries.length})`);
  }

  const body = entries
    .map((entry) => {
      const lines = [`  <url>`, `    <loc>${escapeXml(`${siteUrl}${entry.path}`)}</loc>`];
      if (entry.lastmod) lines.push(`    <lastmod>${entry.lastmod}</lastmod>`);
      if (entry.changefreq) lines.push(`    <changefreq>${entry.changefreq}</changefreq>`);
      if (entry.priority) lines.push(`    <priority>${entry.priority}</priority>`);
      lines.push(`  </url>`);
      return lines.join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;

  if (Buffer.byteLength(xml, 'utf8') >= MAX_SITEMAP_BYTES) {
    throw new Error('Sitemap exceeds Google 50 MB uncompressed limit');
  }

  return xml;
}

function renderSitemapIndex(siteUrl, sections) {
  const body = sections
    .map((section) => {
      const latest = section.entries
        .map((entry) => entry.lastmod)
        .filter(Boolean)
        .sort()
        .at(-1);
      const lines = [`  <sitemap>`, `    <loc>${escapeXml(`${siteUrl}/${section.filename}`)}</loc>`];
      if (latest) lines.push(`    <lastmod>${latest}</lastmod>`);
      lines.push(`  </sitemap>`);
      return lines.join('\n');
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</sitemapindex>
`;
}

export function buildRobotsTxt(siteUrl) {
  return `# FUTURE XY — Crawling rules for ${siteUrl}
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /dashboard/
Disallow: /api/
Disallow: /login/
Disallow: /register/
Disallow: /private/

Sitemap: ${siteUrl}/sitemap.xml
`;
}

async function writeIfChanged(filePath, content) {
  if (existsSync(filePath)) {
    const previous = readFileSync(filePath, 'utf8');
    if (previous === content) return false;
  }
  await writeFile(filePath, content, 'utf8');
  return true;
}

async function removeStaleSplitSitemaps(keepFilenames = new Set()) {
  const files = await readdir(publicDir);
  for (const name of files) {
    if (/^sitemap-[a-z0-9-]+\.xml$/i.test(name) && !keepFilenames.has(name)) {
      await unlink(`${publicDir}${name}`);
    }
  }
}

export async function generateSitemapAndRobots() {
  const siteUrl = resolveSiteUrl();

  const pagesMod = gitLastMod('client/src/pages');
  const servicesMod = gitLastMod('client/src/data/services.js');
  const projectsMod = gitLastMod('client/src/data/projects.js');
  const productsSeedMod = gitLastMod('backend/src/db/seedData.js');

  const productEntries = await publishedProducts(productsSeedMod);

  // Priority follows the documented scale: homepage 1.0, service pages 0.9,
  // about and contact 0.8, other public pages 0.7, legal pages 0.3.
  const pageEntries = [
    { path: '/', lastmod: pagesMod, changefreq: 'weekly', priority: '1.0' },
    { path: '/services', lastmod: servicesMod, changefreq: 'weekly', priority: '0.7' },
    { path: '/services/digital-gifts', lastmod: servicesMod, changefreq: 'weekly', priority: '0.9' },
    { path: '/services/digital-gifts/birthday', lastmod: servicesMod, changefreq: 'monthly', priority: '0.8' },
    { path: '/services/digital-gifts/christmas', lastmod: servicesMod, changefreq: 'monthly', priority: '0.8' },
    { path: '/services/digital-gifts/romantic', lastmod: servicesMod, changefreq: 'monthly', priority: '0.8' },
    { path: '/services/digital-gifts/genna', lastmod: servicesMod, changefreq: 'monthly', priority: '0.8' },
    { path: '/projects', lastmod: projectsMod, changefreq: 'monthly', priority: '0.7' },
    { path: '/products', lastmod: productsSeedMod, changefreq: 'weekly', priority: '0.7' },
    { path: '/about', lastmod: pagesMod, changefreq: 'monthly', priority: '0.8' },
    { path: '/contact', lastmod: pagesMod, changefreq: 'monthly', priority: '0.8' },
    { path: '/privacy-policy', lastmod: pagesMod, changefreq: 'yearly', priority: '0.3' },
    { path: '/cookie-policy', lastmod: pagesMod, changefreq: 'yearly', priority: '0.3' },
    { path: '/terms', lastmod: pagesMod, changefreq: 'yearly', priority: '0.3' },
  ];

  const serviceEntries = services
    .filter((service) => service?.slug && service.available !== false)
    .map((service) => ({
      path: `/services/${service.slug}`,
      lastmod: servicesMod,
      changefreq: 'monthly',
      priority: '0.9',
    }));

  const portfolioEntries = projects
    .filter((project) => project?.slug)
    .map((project) => ({
      path: `/projects/${project.slug}`,
      lastmod: projectsMod,
      changefreq: 'monthly',
      priority: '0.7',
    }));

  const productUrlEntries = productEntries.map((product) => ({
    path: `/products/${product.slug}`,
    lastmod: product.lastmod,
    changefreq: 'weekly',
    priority: '0.7',
  }));

  const seen = new Set();
  const cleanSection = (items) =>
    items
      .map((entry) => ({ ...entry, path: normalizePath(entry.path) }))
      .filter((entry) => {
        if (isBlockedPath(entry.path)) return false;
        if (seen.has(entry.path)) return false;
        seen.add(entry.path);
        return true;
      });

  const sections = [
    { filename: 'sitemap-pages.xml', entries: cleanSection(pageEntries) },
    { filename: 'sitemap-services.xml', entries: cleanSection(serviceEntries) },
    { filename: 'sitemap-products.xml', entries: cleanSection(productUrlEntries) },
    { filename: 'sitemap-portfolio.xml', entries: cleanSection(portfolioEntries) },
  ].filter((section) => section.entries.length > 0);

  const allEntries = sections.flatMap((section) => section.entries);
  const threshold = Number.parseInt(readEnvValue('SITEMAP_INDEX_THRESHOLD'), 10) || DEFAULT_INDEX_THRESHOLD;
  const forceIndex = readEnvValue('SITEMAP_MODE').trim().toLowerCase() === 'index';
  const useIndex = forceIndex || allEntries.length > threshold;

  let changedFiles = 0;

  if (useIndex) {
    const keep = new Set(sections.map((section) => section.filename));
    await removeStaleSplitSitemaps(keep);
    for (const section of sections) {
      if (await writeIfChanged(`${publicDir}${section.filename}`, renderUrlSet(siteUrl, section.entries))) {
        changedFiles += 1;
      }
    }
    if (await writeIfChanged(`${publicDir}sitemap.xml`, renderSitemapIndex(siteUrl, sections))) {
      changedFiles += 1;
    }
  } else {
    await removeStaleSplitSitemaps();
    if (await writeIfChanged(`${publicDir}sitemap.xml`, renderUrlSet(siteUrl, allEntries))) {
      changedFiles += 1;
    }
  }

  if (await writeIfChanged(`${publicDir}robots.txt`, buildRobotsTxt(siteUrl))) {
    changedFiles += 1;
  }

  console.log(
    `[sitemap] ${allEntries.length} URLs (${serviceEntries.length} services, ${portfolioEntries.length} projects, ${productUrlEntries.length} products) for ${siteUrl}${useIndex ? ' [index]' : ''} — ${changedFiles} file(s) updated`,
  );
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectRun) {
  generateSitemapAndRobots().catch((error) => {
    console.error('[sitemap] generation failed:', error);
    process.exit(1);
  });
}
