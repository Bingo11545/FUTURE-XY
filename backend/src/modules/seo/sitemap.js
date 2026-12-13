/**
 * Dynamic XML sitemap for the public catalog.
 *
 * The sitemap that search engines are pointed at is the static file built with
 * the frontend (`client/public/sitemap.xml`). This endpoint serves the same
 * catalog from the API for tooling and for hosts that proxy it.
 *
 * Guarantees:
 * - Every <loc> uses the canonical origin (https://futurexy.com.et), never the
 *   request Host header, a Vercel preview host or localhost.
 * - Slugs are validated before they become paths, so no traversal, query or
 *   fragment can appear.
 * - Values are XML-escaped and control characters are removed.
 * - The product query is bounded and paginated; over 50,000 URLs the endpoint
 *   returns a sitemap index with child sitemap pages.
 * - Failures return a generic 503 with Retry-After. No error detail, path,
 *   query or stack trace reaches the client.
 */
import { API_PREFIX } from '@futurexy/shared/server';
import { env } from '../../config/env.js';
import { ProductModel } from '../../models/Product.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { loadSitemapCatalog } from './catalog.js';
import {
  MAX_URLS_PER_SITEMAP,
  buildSitemapEntries,
  parsePublicOrigin,
  planSitemapPagination,
  productRangeForPage,
  renderSitemapIndex,
  renderUrlSet,
  resolveSitemapOrigin,
} from './sitemapBuilder.js';

/**
 * Public pages that exist in the frontend router. Priorities follow the
 * documented SEO scale. No lastmod: nothing records a real per-page edit date.
 */
const STATIC_PAGES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/services', changefreq: 'weekly', priority: '0.7' },
  { path: '/projects', changefreq: 'monthly', priority: '0.7' },
  { path: '/products', changefreq: 'weekly', priority: '0.7' },
  { path: '/about', changefreq: 'monthly', priority: '0.8' },
  { path: '/contact', changefreq: 'monthly', priority: '0.8' },
  { path: '/privacy-policy', changefreq: 'yearly', priority: '0.3' },
  { path: '/cookie-policy', changefreq: 'yearly', priority: '0.3' },
  { path: '/terms', changefreq: 'yearly', priority: '0.3' },
];

const XML_HEADERS = {
  'Content-Type': 'application/xml; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
};

function sendXml(res, body) {
  res.status(200);
  for (const [key, value] of Object.entries(XML_HEADERS)) res.setHeader(key, value);
  // Public cache: crawlers and monitoring share one database read per hour.
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(body);
}

function sendUnavailable(res, logger, reason) {
  // The reason is for the server log only. The client gets no detail.
  logger.error(`[sitemap] ${reason}`);
  res.status(503);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Retry-After', '300');
  res.send('Sitemap temporarily unavailable. Please retry later.\n');
}

function sendBadRequest(res, message) {
  res.status(400);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.send(`${message}\n`);
}

/**
 * Page comes from the path (`/sitemap-2.xml`), not a query string, so a cached
 * child sitemap always resolves to the same URL and no query parsing sits in
 * front of the crawler-facing output.
 */
function parseRequestedPage(rawPage) {
  if (rawPage === undefined || rawPage === null) return { page: null };
  if (typeof rawPage !== 'string' || !/^[1-9]\d{0,5}$/.test(rawPage)) {
    return { page: null, invalid: true };
  }
  return { page: Number.parseInt(rawPage, 10) };
}

export function createSitemapHandler({
  catalogLoader = loadSitemapCatalog,
  productModel = ProductModel,
  config = env,
  logger = console,
  now = () => Date.now(),
} = {}) {
  return async function sitemapHandler(req, res) {
    const origin = resolveSitemapOrigin({
      siteUrl: config.siteUrl,
      clientUrl: config.clientUrl,
      isProduction: config.isProduction,
    });

    const { page: requestedPage, invalid } = parseRequestedPage(req.params?.page);
    if (invalid) return sendBadRequest(res, 'Invalid sitemap page.');

    let catalog;
    try {
      catalog = await catalogLoader();
    } catch (error) {
      return sendUnavailable(res, logger, `catalog unavailable: ${error?.message ?? 'unknown error'}`);
    }

    const fixed = buildSitemapEntries({
      origin,
      staticPages: STATIC_PAGES,
      serviceSlugs: catalog.services,
      projectSlugs: catalog.projects,
      products: [],
      now: now(),
    });

    let productCount;
    try {
      productCount = await productModel.countDocuments({ status: 'published' });
    } catch (error) {
      return sendUnavailable(res, logger, `product count failed: ${error?.message ?? 'query error'}`);
    }

    if (!Number.isInteger(productCount) || productCount < 0) {
      return sendUnavailable(res, logger, 'product count returned an invalid value');
    }

    const plan = planSitemapPagination({
      fixedCount: fixed.entries.length,
      productCount,
    });

    if (requestedPage !== null && requestedPage > plan.pages) {
      return sendBadRequest(res, 'Invalid sitemap page.');
    }

    if (plan.mode === 'index' && requestedPage === null) {
      const baseOrigin = parsePublicOrigin(config.backendPublicUrl);
      if (!baseOrigin) {
        return sendUnavailable(
          res,
          logger,
          'catalog exceeds one sitemap and BACKEND_PUBLIC_URL is not a public HTTPS origin',
        );
      }

      const pageUrls = Array.from(
        { length: plan.pages },
        (_, index) => `${API_PREFIX}/sitemap-${index + 1}.xml`,
      );

      let body;
      try {
        body = renderSitemapIndex(baseOrigin, pageUrls);
      } catch (error) {
        return sendUnavailable(res, logger, `sitemap index render failed: ${error?.message}`);
      }
      return sendXml(res, body);
    }

    const page = requestedPage ?? 1;
    const range = productRangeForPage(page, {
      fixedCount: fixed.entries.length,
      productCount,
    });

    if (!range) return sendBadRequest(res, 'Invalid sitemap page.');

    let products = [];
    if (range.limit > 0) {
      try {
        products = await productModel
          .find({ status: 'published' })
          .select({ slug: 1, updatedAt: 1, _id: 0 })
          .sort({ order: 1, name: 1, _id: 1 })
          .skip(range.skip)
          .limit(Math.min(range.limit, MAX_URLS_PER_SITEMAP))
          .lean()
          .exec();
      } catch (error) {
        return sendUnavailable(res, logger, `product query failed: ${error?.message ?? 'query error'}`);
      }
    }

    const includeFixed = page === 1;
    const { entries } = buildSitemapEntries({
      origin,
      staticPages: includeFixed ? STATIC_PAGES : [],
      serviceSlugs: includeFixed ? catalog.services : [],
      projectSlugs: includeFixed ? catalog.projects : [],
      products: Array.isArray(products) ? products : [],
      now: now(),
    });

    let body;
    try {
      body = renderUrlSet(entries);
    } catch (error) {
      return sendUnavailable(res, logger, `sitemap render failed: ${error?.message}`);
    }

    return sendXml(res, body);
  };
}

export const getDynamicSitemap = asyncHandler(createSitemapHandler());
/** Paginated child sitemap; the page number comes from the route path. */
export const getDynamicSitemapPage = asyncHandler(createSitemapHandler());
