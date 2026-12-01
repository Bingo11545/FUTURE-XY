#!/usr/bin/env node
/**
 * Writes `client/public/sitemap.xml` and `client/public/robots.txt` before a build.
 *
 * URLs come from real data, not a hand-kept list:
 * - every service in `src/data/services.js`
 * - every published product from `GET /products` (falls back to the seeded catalog when the API
 *   is not running, so a frontend-only build never ships an empty sitemap)
 *
 * Environment:
 *   SITE_URL      public origin used in <loc> and the robots.txt Sitemap line
 *                 (default https://futurexy.com)
 *   PRODUCTS_API  API base used to read published products
 *                 (default http://127.0.0.1:5000/api/v1)
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { services } from '../src/data/services.js';
import { projects } from '../src/data/projects.js';

const SITE_URL = (process.env.SITE_URL || 'https://futurexy.com').replace(/\/+$/, '');
const API_URL = (process.env.PRODUCTS_API || 'http://127.0.0.1:5000/api/v1').replace(/\/+$/, '');
const publicDir = fileURLToPath(new URL('../public/', import.meta.url));

const STATIC_ROUTES = [
  { path: '/', priority: '1.0' },
  { path: '/services', priority: '0.9' },
  { path: '/projects', priority: '0.9' },
  { path: '/products', priority: '0.9' },
  { path: '/about', priority: '0.6' },
  { path: '/contact', priority: '0.7' },
  { path: '/privacy-policy', priority: '0.3' },
  { path: '/cookie-policy', priority: '0.3' },
  { path: '/terms', priority: '0.3' },
];

async function publishedProductSlugs() {
  try {
    const response = await fetch(`${API_URL}/products?limit=200`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    const slugs = (payload.data ?? []).map((product) => product.slug).filter(Boolean);
    if (!slugs.length) throw new Error('API returned no products');
    console.log(`[sitemap] ${slugs.length} published products read from ${API_URL}`);
    return slugs;
  } catch (error) {
    const { productsSeed } = await import('../../backend/src/db/seedData.js');
    console.warn(
      `[sitemap] API unavailable (${error.message}); using the ${productsSeed.length} seeded product slugs`,
    );
    return productsSeed.map((product) => product.slug);
  }
}

const escapeXml = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const today = new Date().toISOString().slice(0, 10);

async function main() {
  const productSlugs = await publishedProductSlugs();

  const urls = [
    ...STATIC_ROUTES.map((route) => ({ ...route, path: route.path })),
    ...services.map((service) => ({ path: `/services/${service.slug}`, priority: '0.8' })),
    ...projects.map((project) => ({ path: `/projects/${project.slug}`, priority: '0.8' })),
    ...productSlugs.map((slug) => ({ path: `/products/${slug}`, priority: '0.7' })),
  ];

  // A product slug that matches an earlier entry must not be listed twice.
  const seen = new Set();
  const entries = urls.filter((entry) => {
    if (seen.has(entry.path)) return false;
    seen.add(entry.path);
    return true;
  });

  const body = entries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(`${SITE_URL}${entry.path}`)}</loc>
    <lastmod>${today}</lastmod>
    <priority>${entry.priority}</priority>
  </url>`,
    )
    .join('\n');

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;

  const robots = `# ${SITE_URL}
User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;

  await writeFile(`${publicDir}sitemap.xml`, sitemap, 'utf8');
  await writeFile(`${publicDir}robots.txt`, robots, 'utf8');

  console.log(
    `[sitemap] wrote ${entries.length} URLs (${services.length} services, ${projects.length} projects, ${productSlugs.length} products) for ${SITE_URL}`,
  );
}

main().catch((error) => {
  console.error('[sitemap] generation failed:', error);
  process.exit(1);
});
