import { env } from '../../config/env.js';
import { servicesSeed } from '../../db/seedData.js';
import { ProductModel } from '../../models/Product.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const DEFAULT_SITE_URL = 'https://futurexy.com.et';

function resolveProductionOrigin() {
  const candidates = [env.siteUrl, ...String(env.clientUrl ?? '').split(',')];
  for (const raw of candidates) {
    const candidate = raw.trim();
    if (!candidate) continue;
    try {
      const parsed = new URL(candidate);
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '0.0.0.0' ||
        host === '::1' ||
        host.endsWith('.local') ||
        host.endsWith('.localhost')
      ) {
        continue;
      }
      parsed.protocol = 'https:';
      return parsed.origin;
    } catch {
      continue;
    }
  }
  return DEFAULT_SITE_URL;
}

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

async function loadCatalogSlugs() {
  let serviceSlugs = servicesSeed.map((item) => item.slug).filter(Boolean);
  let projectSlugs = [];

  try {
    const { services } = await import('../../../../client/src/data/services.js');
    serviceSlugs = services
      .filter((item) => item?.slug && item.available !== false)
      .map((item) => item.slug);
  } catch {
    /* client workspace not co-located; use seeded services */
  }

  try {
    const { projects } = await import('../../../../client/src/data/projects.js');
    projectSlugs = projects.filter((item) => item?.slug).map((item) => item.slug);
  } catch {
    /* client workspace not co-located */
  }

  return { serviceSlugs, projectSlugs };
}

export const getDynamicSitemap = asyncHandler(async (_req, res) => {
  const siteUrl = resolveProductionOrigin();
  const today = new Date().toISOString().slice(0, 10);

  const [{ serviceSlugs, projectSlugs }, products] = await Promise.all([
    loadCatalogSlugs(),
    ProductModel.find({ status: 'published' })
      .select('slug updatedAt')
      .sort({ order: 1, name: 1 })
      .lean(),
  ]);

  const urls = [
    { path: '/', lastmod: today, changefreq: 'weekly', priority: '1.0' },
    { path: '/services', lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { path: '/projects', lastmod: today, changefreq: 'monthly', priority: '0.9' },
    { path: '/products', lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { path: '/about', lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { path: '/contact', lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { path: '/privacy-policy', lastmod: today, changefreq: 'yearly', priority: '0.3' },
    { path: '/cookie-policy', lastmod: today, changefreq: 'yearly', priority: '0.3' },
    { path: '/terms', lastmod: today, changefreq: 'yearly', priority: '0.3' },
    ...serviceSlugs.map((slug) => ({
      path: `/services/${slug}`,
      lastmod: today,
      changefreq: 'monthly',
      priority: '0.8',
    })),
    ...projectSlugs.map((slug) => ({
      path: `/projects/${slug}`,
      lastmod: today,
      changefreq: 'monthly',
      priority: '0.8',
    })),
    ...products
      .filter((product) => product?.slug)
      .map((product) => ({
        path: `/products/${product.slug}`,
        lastmod: product.updatedAt ? new Date(product.updatedAt).toISOString().slice(0, 10) : today,
        changefreq: 'weekly',
        priority: '0.8',
      })),
  ];

  const seen = new Set();
  const entries = urls.filter((entry) => {
    if (seen.has(entry.path)) return false;
    seen.add(entry.path);
    return true;
  });

  const body = entries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(`${siteUrl}${entry.path}`)}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.status(200).send(xml);
});
