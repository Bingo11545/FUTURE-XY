#!/usr/bin/env node
/**
 * Static SEO checks for the built client.
 *
 * Run after `npm run build -w client`:
 *   node scripts/check-service-seo.mjs
 *
 * Verifies, for every prerendered service page:
 * - exactly one <title>, meta description, canonical and H1
 * - the canonical URL matches the sitemap URL for that page
 * - the JSON-LD block parses and contains Service + FAQPage + BreadcrumbList
 * - no noindex directive
 * and checks the sitemap for absolute HTTPS URLs, duplicates, blocked paths
 * and canonical/sitemap agreement.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'client', 'dist');
const servicesDir = join(dist, 'services');
const sitemapPath = join(dist, 'sitemap.xml');
const robotsPath = join(dist, 'robots.txt');

const failures = [];
const warnings = [];
const fail = (message) => failures.push(message);
const warn = (message) => warnings.push(message);

if (!existsSync(sitemapPath)) fail('dist/sitemap.xml is missing (run the client build first)');
if (!existsSync(robotsPath)) fail('dist/robots.txt is missing');
if (!existsSync(servicesDir)) fail('dist/services/ is missing, so no page was prerendered');

const sitemap = existsSync(sitemapPath) ? readFileSync(sitemapPath, 'utf8') : '';
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim());

// Basic well-formedness: every opened <url> closes, one <urlset> root.
const openUrls = (sitemap.match(/<url>/g) ?? []).length;
const closeUrls = (sitemap.match(/<\/url>/g) ?? []).length;
if (openUrls !== closeUrls) fail(`sitemap has ${openUrls} <url> and ${closeUrls} </url> tags`);
if ((sitemap.match(/<urlset/g) ?? []).length !== 1) fail('sitemap must contain exactly one <urlset> root');

const seen = new Set();
for (const loc of locs) {
  if (!/^https:\/\//.test(loc)) fail(`sitemap URL is not absolute HTTPS: ${loc}`);
  if (seen.has(loc)) fail(`duplicate sitemap URL: ${loc}`);
  seen.add(loc);
  if (/\/(admin|dashboard|login|register|private|api)\b/i.test(new URL(loc).pathname)) {
    fail(`sitemap contains a private path: ${loc}`);
  }
  if (/\/(pwa-development|mobile-app-development|google-business-profile|instagram-boost|tiktok-boost|desktop-application-development|facebook-ads-boost)$/.test(loc)) {
    fail(`sitemap contains a redirecting legacy URL: ${loc}`);
  }
}

const serviceDirs = existsSync(servicesDir)
  ? readdirSync(servicesDir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)
  : [];

// Vercel needs one rewrite per prerendered URL. A new service page that is not
// added there still works, but it is served by the SPA fallback instead of the
// prerendered file, so the mismatch is reported here.
const vercelPath = join(root, 'vercel.json');
if (existsSync(vercelPath)) {
  const config = JSON.parse(readFileSync(vercelPath, 'utf8'));
  const rewrite = (config.rewrites ?? []).find((rule) =>
    String(rule.destination ?? '').includes('/services/$1/index.html'),
  );
  if (!rewrite) {
    fail('vercel.json has no rewrite for prerendered service pages');
  } else {
    const pattern = new RegExp(`^${rewrite.source}$`);
    for (const slug of serviceDirs) {
      if (!pattern.test(`/services/${slug}`)) {
        fail(`vercel.json rewrite does not cover /services/${slug}`);
      }
    }
  }
}

if (serviceDirs.length === 0) fail('no prerendered service pages found');

const titles = new Map();
const descriptions = new Map();
const cells = [];

for (const slug of serviceDirs) {
  const file = join(servicesDir, slug, 'index.html');
  if (!existsSync(file)) {
    fail(`${slug}: index.html missing`);
    continue;
  }

  const html = readFileSync(file, 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  const title = head.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.trim() ?? '';
  const description = head.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  const canonical = head.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? '';
  const robots = head.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? '';
  const h1s = html.match(/<h1[^>]*>[\s\S]*?<\/h1>/g) ?? [];
  const jsonLd = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)?.[1] ?? '';
  const body = html.slice(html.indexOf('<div id="root">'));

  if (!title) fail(`${slug}: missing <title>`);
  if (!description) fail(`${slug}: missing meta description`);
  if (!canonical) fail(`${slug}: missing canonical`);
  if (!/index/.test(robots) || /noindex/.test(robots)) fail(`${slug}: robots is "${robots}"`);
  if (h1s.length !== 1) fail(`${slug}: expected 1 <h1>, found ${h1s.length}`);
  if (body.length < 4000) warn(`${slug}: rendered body is ${body.length} bytes, check the content`);

  if (title) {
    if (titles.has(title)) fail(`${slug}: duplicate title with ${titles.get(title)}`);
    titles.set(title, slug);
  }
  if (description) {
    if (descriptions.has(description)) fail(`${slug}: duplicate meta description with ${descriptions.get(description)}`);
    descriptions.set(description, slug);
  }

  const expectedUrl = `https://futurexy.com.et/services/${slug}`;
  if (canonical && canonical !== expectedUrl) fail(`${slug}: canonical is ${canonical}, expected ${expectedUrl}`);
  if (canonical && !locs.includes(canonical)) fail(`${slug}: canonical is not in the sitemap`);
  if (!locs.includes(expectedUrl)) fail(`${slug}: page is missing from the sitemap`);

  if (!jsonLd) {
    fail(`${slug}: missing JSON-LD`);
  } else {
    try {
      const data = JSON.parse(jsonLd);
      const types = (data['@graph'] ?? []).map((node) => node['@type']);
      for (const required of ['Organization', 'WebSite', 'WebPage', 'BreadcrumbList', 'Service', 'FAQPage']) {
        if (!types.includes(required)) fail(`${slug}: JSON-LD is missing ${required}`);
      }
    } catch (error) {
      fail(`${slug}: JSON-LD is not valid JSON (${error.message})`);
    }
  }

  if (!/aria-label="Breadcrumb"/.test(html)) fail(`${slug}: breadcrumb navigation missing`);
  if (!/href="\/contact"/.test(html)) fail(`${slug}: no link to the contact page`);
  if (!/href="\/services\//.test(html)) fail(`${slug}: no internal link to a related service`);

  cells.push({ slug, title, description, canonical, inSitemap: locs.includes(expectedUrl) });
}

const robots = existsSync(robotsPath) ? readFileSync(robotsPath, 'utf8') : '';
if (!/Sitemap:\s*https:\/\/futurexy\.com\.et\/sitemap\.xml/.test(robots)) {
  fail('robots.txt does not reference the absolute sitemap URL');
}
if (/Disallow:\s*\/\s*$/m.test(robots)) fail('robots.txt blocks the whole site');
if (/Disallow:\s*\/(assets|src)\//.test(robots)) fail('robots.txt blocks CSS or JavaScript assets');

console.log(`Checked ${serviceDirs.length} prerendered service pages and ${locs.length} sitemap URLs.`);
for (const row of cells) {
  console.log(`  ${row.slug} | ${row.title} | ${row.canonical && row.inSitemap ? 'in sitemap' : 'MISSING'}`);
}
for (const message of warnings) console.log(`warn: ${message}`);
for (const message of failures) console.log(`FAIL: ${message}`);

if (failures.length) {
  console.log(`\n${failures.length} failure(s).`);
  process.exit(1);
}
console.log('\nAll service SEO checks passed.');
