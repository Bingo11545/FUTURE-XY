/**
 * Dynamic sitemap tests: domain resolution, slug and URL validation, XML
 * safety, date handling, pagination limits, database failure handling and the
 * real frontend catalog import.
 *
 * Run: node tests/sitemap.test.mjs  (or `npm run test:sitemap -w backend`)
 */
import assert from 'node:assert/strict';

// The app config validates on import, so provide a complete development
// environment before loading any application module.
process.env.NODE_ENV = 'development';
process.env.PORT = '5055';
process.env.CLIENT_URL = 'https://futurexy.com.et';
process.env.ADMIN_URL = 'https://future-xy-9ya.vercel.app';
process.env.SITE_URL = 'https://futurexy.com.et';
process.env.TRUST_PROXY = '1';
process.env.SESSION_SECRET = 'test-session-secret-value-1234567890';
process.env.COOKIE_SECRET = 'test-cookie-secret-value-1234567890';
process.env.MONGODB_URI = '';

const builder = await import('../src/modules/seo/sitemapBuilder.js');
const { createSitemapHandler } = await import('../src/modules/seo/sitemap.js');
const { loadSitemapCatalog } = await import('../src/modules/seo/catalog.js');

const results = [];
function check(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
    console.log(`PASS  ${name}`);
  } catch (error) {
    results.push({ name, ok: false });
    console.log(`FAIL  ${name} — ${error.message}`);
  }
}
async function checkAsync(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`PASS  ${name}`);
  } catch (error) {
    results.push({ name, ok: false });
    console.log(`FAIL  ${name} — ${error.message}`);
  }
}

const CANONICAL = 'https://futurexy.com.et';
const silentLogger = { error() {} };

function createRes() {
  const headers = {};
  return {
    statusCode: 200,
    headers,
    body: '',
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(key, value) {
      headers[key.toLowerCase()] = value;
    },
    send(body) {
      this.body = String(body);
      return this;
    },
  };
}

function makeProductModel({ count = 0, docs = [], countError, findError, onQuery } = {}) {
  return {
    async countDocuments() {
      if (countError) throw countError;
      return count;
    },
    find() {
      const state = { skip: 0, limit: null };
      const query = {
        select() {
          return query;
        },
        sort() {
          return query;
        },
        skip(value) {
          state.skip = value;
          return query;
        },
        limit(value) {
          state.limit = value;
          return query;
        },
        lean() {
          return query;
        },
        async exec() {
          if (findError) throw findError;
          onQuery?.(state);
          // `docs` stands for the page the database would return for this
          // skip/limit window, so the fake does not slice by skip again.
          if (state.limit === null) return docs;
          return docs.slice(0, state.limit);
        },
      };
      return query;
    },
  };
}

const baseConfig = {
  siteUrl: CANONICAL,
  clientUrl: CANONICAL,
  isProduction: true,
  backendPublicUrl: '',
};

const catalog = { services: ['seo', 'website-development'], projects: ['yeshicloth'] };

function makeHandler(overrides = {}) {
  return createSitemapHandler({
    catalogLoader: async () => catalog,
    productModel: makeProductModel(),
    config: baseConfig,
    logger: silentLogger,
    now: () => Date.parse('2026-12-09T00:00:00Z'),
    ...overrides,
  });
}

const count = (xml, needle) => xml.split(needle).length - 1;

/* ---------------------------------------------------------- 1-5 Domain rules */

check('1. approved production SITE_URL resolves to the canonical HTTPS origin', () => {
  assert.equal(
    builder.resolveSitemapOrigin({ siteUrl: 'https://futurexy.com.et', clientUrl: '', isProduction: true }),
    CANONICAL,
  );
  assert.equal(
    builder.resolveSitemapOrigin({ siteUrl: 'https://www.futurexy.com.et', clientUrl: '', isProduction: true }),
    CANONICAL,
  );
});

check('2. an unapproved production domain falls back to the canonical origin', () => {
  assert.equal(
    builder.resolveSitemapOrigin({
      siteUrl: 'https://evil.example.com',
      clientUrl: 'https://also-bad.example.net',
      isProduction: true,
    }),
    CANONICAL,
  );
});

check('3. localhost is never used in production', () => {
  assert.equal(
    builder.resolveSitemapOrigin({ siteUrl: 'http://localhost:5173', clientUrl: 'http://127.0.0.1:5173', isProduction: true }),
    CANONICAL,
  );
});

check('4. malformed or unsafe environment values do not throw and fall back', () => {
  const bad = [
    'not a url',
    'ftp://futurexy.com.et',
    'https://user:pass@futurexy.com.et',
    'https://futurexy.com.et/path',
    'https://futurexy.com.et?x=1',
    'https://futurexy.com.et#frag',
    '',
    null,
    undefined,
  ];
  for (const siteUrl of bad) {
    assert.doesNotThrow(() =>
      builder.resolveSitemapOrigin({ siteUrl, clientUrl: siteUrl, isProduction: true }),
    );
    assert.equal(
      builder.resolveSitemapOrigin({ siteUrl, clientUrl: siteUrl, isProduction: true }),
      CANONICAL,
    );
  }
});

check('5. a Vercel preview domain is rejected in production', () => {
  assert.equal(
    builder.resolveSitemapOrigin({
      siteUrl: 'https://future-xy-git-main-team.vercel.app',
      clientUrl: 'https://future-xy-abc.vercel.app',
      isProduction: true,
    }),
    CANONICAL,
  );
});

check('5b. development may use a loopback origin, predictably', () => {
  assert.equal(
    builder.resolveSitemapOrigin({ siteUrl: 'http://localhost:5173', clientUrl: '', isProduction: false }),
    'http://localhost:5173',
  );
  assert.equal(
    builder.resolveSitemapOrigin({ siteUrl: 'https://evil.example', clientUrl: '', isProduction: false }),
    CANONICAL,
  );
});

/* ------------------------------------------------ 6-8 Slug and URL validation */

check('6. invalid service slugs are dropped, valid slugs are kept', () => {
  const { entries, rejected } = builder.buildSitemapEntries({
    serviceSlugs: [
      'seo',
      '',
      ' ',
      '..',
      '../admin',
      'seo/../x',
      'seo?x=1',
      'seo#frag',
      'a%2f',
      'a b',
      'x'.repeat(81),
      null,
      42,
    ],
  });
  assert.deepEqual(entries.map((entry) => entry.loc), [`${CANONICAL}/services/seo`]);
  assert.equal(rejected.services, 12);
});

check('7. invalid project slugs are dropped', () => {
  const { entries, rejected } = builder.buildSitemapEntries({
    projectSlugs: ['yeshicloth', '../yeshicloth', 'yeshicloth/', 'YESHICLOTH?x=1', ''],
  });
  assert.deepEqual(entries.map((entry) => entry.loc), [`${CANONICAL}/projects/yeshicloth`]);
  // Traversal, trailing slash, query string and empty value are all rejected.
  assert.equal(rejected.projects, 4);
});

check('8. invalid product slugs are dropped and valid ones are kept', () => {
  const { entries, rejected } = builder.buildSitemapEntries({
    products: [
      { slug: 'telegram-premium', updatedAt: '2026-12-01T10:00:00Z' },
      { slug: '../etc/passwd' },
      { slug: '' },
      { slug: 'x'.repeat(120) },
      { slug: null },
    ],
  });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].loc, `${CANONICAL}/products/telegram-premium`);
  assert.equal(rejected.products, 4);
});

check('15. every generated URL is canonical, without query or fragment', () => {
  const { entries } = builder.buildSitemapEntries({
    staticPages: [{ path: '/' }, { path: '/services' }],
    serviceSlugs: ['seo'],
    projectSlugs: ['yeshicloth'],
    products: [{ slug: 'telegram-stars', updatedAt: '2026-12-01T00:00:00Z' }],
  });
  assert.equal(entries.length, 5);
  for (const entry of entries) {
    assert.ok(entry.loc.startsWith(`${CANONICAL}/`) || entry.loc === `${CANONICAL}/`, entry.loc);
    assert.ok(!entry.loc.includes('?'), entry.loc);
    assert.ok(!entry.loc.includes('#'), entry.loc);
    assert.ok(!entry.loc.slice(CANONICAL.length).includes('//'), entry.loc);
    assert.equal(new URL(entry.loc).origin, CANONICAL);
  }
});

check('14. duplicate URLs collapse after normalisation', () => {
  const { entries } = builder.buildSitemapEntries({
    staticPages: [{ path: '/' }, { path: '/' }, { path: '//evil.example' }, { path: '/about/' }],
    serviceSlugs: ['seo', 'seo', 'SEO'],
    projectSlugs: ['yeshicloth', 'yeshicloth'],
    products: [
      { slug: 'telegram-stars' },
      { slug: 'telegram-stars' },
      { slug: 'TELEGRAM-STARS' },
    ],
  });
  const locs = entries.map((entry) => entry.loc);
  assert.equal(new Set(locs).size, locs.length);
  assert.equal(locs.filter((loc) => loc === `${CANONICAL}/services/seo`).length, 1);
  assert.equal(locs.filter((loc) => loc.startsWith(`${CANONICAL}/products/`)).length, 1);
  assert.ok(!locs.some((loc) => loc.includes('evil.example')));
});

/* -------------------------------------------------------- 9-11 XML and dates */

check('9. XML special characters are escaped', () => {
  assert.equal(
    builder.escapeXml(`a&b<c>"d"'e'`),
    'a&amp;b&lt;c&gt;&quot;d&quot;&apos;e&apos;',
  );
});

check('10. invalid XML control characters are removed', () => {
  assert.equal(builder.escapeXml('a\u0000b\u0007c\u001Fd'), 'abcd');
  assert.equal(builder.hasInvalidXmlChars('a\u0000b'), true);
  assert.equal(builder.hasInvalidXmlChars('clean & escaped'), false);
});

check('11. invalid product dates produce no lastmod', () => {
  const now = Date.parse('2026-12-09T00:00:00Z');
  for (const value of ['not-a-date', '2026-13-45', '1999-12-31', '2030-01-01', new Date('nope')]) {
    assert.equal(builder.normalizeLastmod(value, { now }), '', String(value));
  }
  assert.equal(builder.normalizeLastmod('2026-12-01T10:00:00Z', { now }), '2026-12-01');
  assert.equal(builder.normalizeLastmod(new Date('2026-02-03T00:00:00Z'), { now }), '2026-02-03');
});

check('11b. an invalid product date drops only the date, not the URL', () => {
  const { entries } = builder.buildSitemapEntries({
    products: [{ slug: 'telegram-stars', updatedAt: 'garbage' }],
  });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].lastmod, '');
});

check('17. rendered XML follows the sitemap protocol', () => {
  const { entries } = builder.buildSitemapEntries({
    staticPages: [{ path: '/', changefreq: 'weekly', priority: '1.0' }],
    products: [{ slug: 'telegram-stars', updatedAt: '2026-12-01T00:00:00Z' }],
  });
  const xml = builder.renderUrlSet(entries);
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.equal(count(xml, '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), 1);
  assert.equal(count(xml, '</urlset>'), 1);
  assert.equal(count(xml, '<url>'), 2);
  assert.equal(count(xml, '</url>'), 2);
  assert.equal(count(xml, '<lastmod>'), 1, 'static pages must not carry a lastmod');
  assert.ok(!/<[^>]*[\u0000-\u0008]/.test(xml));
});

/* --------------------------------------------------------- 16 Size strategy */

check('16. the 50,000 URL boundary is enforced and paginated', () => {
  assert.equal(builder.planSitemapPagination({ fixedCount: 11, productCount: 49_989 }).mode, 'urlset');
  assert.equal(builder.planSitemapPagination({ fixedCount: 11, productCount: 49_990 }).mode, 'index');

  const plan = builder.planSitemapPagination({ fixedCount: 11, productCount: 50_000 });
  assert.equal(plan.mode, 'index');
  assert.equal(plan.pages, 2);

  assert.deepEqual(builder.productRangeForPage(1, { fixedCount: 11, productCount: 50_000 }), {
    skip: 0,
    limit: 49_989,
  });
  assert.deepEqual(builder.productRangeForPage(2, { fixedCount: 11, productCount: 50_000 }), {
    skip: 49_989,
    limit: 50_000,
  });

  const tooMany = Array.from({ length: 50_001 }, (_, index) => ({
    loc: `${CANONICAL}/products/p-${index}`,
  }));
  assert.throws(() => builder.renderUrlSet(tooMany), /50,?000|50000/);
});

/* ------------------------------------------------- 12-13 Controller behaviour */

await checkAsync('12. an empty product database still returns a valid sitemap', async () => {
  const res = createRes();
  await makeHandler()({ params: {} }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['content-type'], 'application/xml; charset=utf-8');
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['cache-control'], 'public, max-age=3600');
  assert.ok(res.body.includes(`<loc>${CANONICAL}/</loc>`));
  assert.ok(res.body.includes(`<loc>${CANONICAL}/services/seo</loc>`));
  assert.ok(res.body.includes(`<loc>${CANONICAL}/projects/yeshicloth</loc>`));
  assert.ok(!res.body.includes('<lastmod>'), 'no invented dates for static, service or project pages');
});

await checkAsync('13a. a database count failure returns a generic 503', async () => {
  const res = createRes();
  await makeHandler({
    productModel: makeProductModel({ countError: new Error('connect ECONNREFUSED mongodb://user:pass@host') }),
  })({ params: {} }, res);

  assert.equal(res.statusCode, 503);
  assert.equal(res.headers['retry-after'], '300');
  assert.equal(res.headers['cache-control'], 'no-store');
  for (const leak of ['ECONNREFUSED', 'mongodb://', 'user:pass', 'stack', 'Error']) {
    assert.ok(!res.body.includes(leak), `response leaked ${leak}`);
  }
});

await checkAsync('13b. a product query failure returns a generic 503', async () => {
  const res = createRes();
  await makeHandler({
    productModel: makeProductModel({ count: 3, findError: new Error('query failed') }),
  })({ params: {} }, res);

  assert.equal(res.statusCode, 503);
  assert.ok(res.body.includes('temporarily unavailable'));
});

await checkAsync('13c. an unavailable catalog fails loudly instead of returning an empty sitemap', async () => {
  const logged = [];
  const res = createRes();
  await makeHandler({
    catalogLoader: async () => {
      throw new Error('Cannot find module client/src/data/services.js');
    },
    logger: { error: (message) => logged.push(message) },
  })({ params: {} }, res);

  assert.equal(res.statusCode, 503);
  assert.equal(logged.length, 1);
  assert.ok(!res.body.includes('Cannot find module'));
});

await checkAsync('the request Host header cannot change the sitemap domain', async () => {
  const res = createRes();
  await makeHandler({
    config: { ...baseConfig, siteUrl: 'https://evil.example', clientUrl: 'https://evil.example' },
  })({ params: {}, headers: { host: 'attacker.example' }, originalUrl: '/api/v1/sitemap.xml' }, res);

  assert.equal(res.statusCode, 200);
  assert.ok(!res.body.includes('evil.example'));
  assert.ok(!res.body.includes('attacker.example'));
  assert.ok(res.body.includes(`<loc>${CANONICAL}/</loc>`));
});

check('the product query is bounded to the remaining page capacity', async () => {
  const seen = [];
  const res = createRes();
  await makeHandler({
    productModel: makeProductModel({
      count: 12,
      docs: Array.from({ length: 12 }, (_, index) => ({
        slug: `product-${index}`,
        updatedAt: '2026-12-01T00:00:00Z',
      })),
      onQuery: (state) => seen.push(state),
    }),
  })({ params: {} }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].skip, 0);
  assert.ok(seen[0].limit <= builder.MAX_URLS_PER_SITEMAP);
  assert.equal(seen[0].limit, 12);
  // 12 fixed URLs (9 static, 2 services, 1 project) plus 12 products.
  assert.equal(count(res.body, '<loc>'), 24);
});

/* ------------------------------------------------------- Paginated sitemap */

const manyProducts = Array.from({ length: 21 }, (_, index) => ({
  slug: `bulk-${index}`,
  updatedAt: '2026-12-01T00:00:00Z',
}));

await checkAsync('a catalog over 50,000 URLs returns a sitemap index', async () => {
  const res = createRes();
  await makeHandler({
    config: { ...baseConfig, backendPublicUrl: 'https://future-xy.app.aletcloud.com' },
    productModel: makeProductModel({ count: 50_010, docs: manyProducts }),
  })({ params: {} }, res);

  assert.equal(res.statusCode, 200);
  assert.ok(res.body.includes('<sitemapindex'));
  assert.ok(res.body.includes('<loc>https://future-xy.app.aletcloud.com/api/v1/sitemap-1.xml</loc>'));
  assert.ok(res.body.includes('<loc>https://future-xy.app.aletcloud.com/api/v1/sitemap-2.xml</loc>'));
  assert.ok(!res.body.includes('?page='));
  assert.equal(count(res.body, '<sitemap>'), 2);
});

await checkAsync('an index without BACKEND_PUBLIC_URL fails safely', async () => {
  const res = createRes();
  await makeHandler({
    productModel: makeProductModel({ count: 50_010 }),
  })({ params: {} }, res);

  assert.equal(res.statusCode, 503);
});

await checkAsync('page 2 returns only the remaining product URLs', async () => {
  const seen = [];
  const res = createRes();
  await makeHandler({
    config: { ...baseConfig, backendPublicUrl: 'https://future-xy.app.aletcloud.com' },
    productModel: makeProductModel({
      count: 50_010,
      docs: manyProducts,
      onQuery: (state) => seen.push(state),
    }),
  })({ params: { page: '2' } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(count(res.body, '<url>'), 21);
  assert.ok(!res.body.includes(`<loc>${CANONICAL}/</loc>`), 'page 2 must not repeat static pages');
  assert.ok(!res.body.includes('/services/'), 'page 2 must not repeat service pages');
  assert.equal(seen[0].skip, 49_988);
});

await checkAsync('invalid page numbers are rejected', async () => {
  for (const page of ['0', '00', 'abc', '-1', '1e3', '3']) {
    const res = createRes();
    await makeHandler({
      config: { ...baseConfig, backendPublicUrl: 'https://future-xy.app.aletcloud.com' },
      productModel: makeProductModel({ count: 50_010 }),
    })({ params: { page } }, res);
    assert.equal(res.statusCode, 400, `page ${page}`);
  }

  const ok = createRes();
  await makeHandler({ productModel: makeProductModel({ count: 0 }) })({ params: { page: '1' } }, ok);
  assert.equal(ok.statusCode, 200);
});

/* ----------------------------------------------- Real frontend catalog import */

await checkAsync('the frontend catalog imports from the backend deployment', async () => {
  const imported = await loadSitemapCatalog();
  assert.equal(imported.services.length, 20);
  assert.ok(imported.services.includes('website-development'));
  assert.ok(imported.services.includes('progressive-web-apps'));
  assert.ok(imported.services.includes('digital-birthday-gifts'));
  assert.ok(imported.services.includes('romantic-gifts-girlfriend-proposals'));
  assert.deepEqual(imported.projects, ['yeshicloth']);
});

/* ---------------------------------------------------- Real HTTP integration */

await checkAsync('the mounted route serves a valid sitemap over HTTP', async () => {
  const { connectDatabase, disconnectDatabase } = await import('../src/config/database.js');
  const { createApp } = await import('../src/app.js');
  const { ProductModel } = await import('../src/models/Product.js');

  await connectDatabase();
  let server;
  try {
    await ProductModel.create({
      name: 'Smoke product',
      slug: 'smoke-product',
      shortDescription: 'Smoke test product',
      status: 'published',
    });

    const app = createApp();
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    const { port } = server.address();

    const response = await fetch(`http://127.0.0.1:${port}/api/v1/sitemap.xml`);
    const body = await response.text();

    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'application/xml; charset=utf-8');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.match(response.headers.get('cache-control') ?? '', /public/);
    assert.ok(body.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
    assert.ok(body.includes(`<loc>${CANONICAL}/</loc>`));
    assert.ok(body.includes(`<loc>${CANONICAL}/services/website-development</loc>`));
    assert.ok(body.includes(`<loc>${CANONICAL}/products/smoke-product</loc>`));
    assert.ok(!body.includes('localhost'));
    assert.ok(!/<loc>[^<]*(localhost|127\.0\.0\.1|vercel\.app)/.test(body));

    // The paginated child route parses its page number from the path only.
    const child = await fetch(`http://127.0.0.1:${port}/api/v1/sitemap-1.xml`);
    assert.equal(child.status, 200);
    assert.match(await child.text(), /<urlset/);

    const badChild = await fetch(`http://127.0.0.1:${port}/api/v1/sitemap-abc.xml`);
    assert.equal(badChild.status, 400);
  } finally {
    await new Promise((resolve) => (server ? server.close(resolve) : resolve()));
    await disconnectDatabase();
  }
});

/* ----------------------------------------------------------------- Summary */

const passed = results.filter((entry) => entry.ok).length;
const failed = results.length - passed;
console.log(`\n${passed}/${results.length} sitemap checks passed (${failed} failed, 0 skipped)`);
if (failed > 0) process.exit(1);
