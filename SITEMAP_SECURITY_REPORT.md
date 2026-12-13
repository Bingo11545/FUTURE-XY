# Dynamic Sitemap Controller — Security Audit and Hardening Report

Scope: `GET /api/v1/sitemap.xml` in the FUTURE XY backend, plus the catalog and
XML helpers it depends on.
Date: 9 December 2026.

The controller pasted in the request was empty. This review audited the
controller that exists in the repository, `backend/src/modules/seo/sitemap.js`,
and the code around it.

---

## A. Executive Summary

The sitemap endpoint was publicly reachable and mostly functional, but it trusted
configuration and database values more than it should:

- It accepted any non-local HTTPS host from `SITE_URL` or `CLIENT_URL`, so a
  preview or staging value could publish a sitemap on the wrong domain.
- Slugs from the frontend catalog and from MongoDB became URL paths without
  validation. A slug containing `..`, `/` or a query string could produce a path
  outside the intended route.
- One invalid `updatedAt` value threw `RangeError` inside the handler and turned
  the endpoint into a 500.
- The product query was unbounded and the protocol limits (50,000 URLs, 50 MB)
  were not enforced.
- A failed import of the frontend catalog was swallowed and replaced by an older
  seed list, so the endpoint could answer 200 with stale or missing URLs.

All of these are fixed. URLs are now built only from `https://futurexy.com.et`,
slugs are validated, dates are normalised, values are XML-escaped with control
characters removed, the product query is bounded and paginated, and a catalog
failure returns a logged 503 instead of a misleading sitemap.

Verified locally: 29 new sitemap checks, 72 security checks, 42 environment
checks, 8 database-TLS checks, 0 audit findings, and the generated XML parsed by
a real XML parser. Not verified on the live deployment.

---

## B. Findings

### F-01 — Sitemap domain followed any configured HTTPS host

- **Severity:** Medium (configuration weakness, not an exploitable injection).
- **Original problem:** `resolveProductionOrigin()` read `SITE_URL` and
  `CLIENT_URL`, skipped loopback and `*.local` hosts, then returned the first
  candidate with the protocol forced to `https:`.
- **Exploitability:** Not directly exploitable by an unauthenticated user. It
  required control of environment values or a deployment that set a preview
  origin. Impact was SEO damage: canonical URLs on a preview or unrelated host,
  which search engines then treat as the site.
- **Fix:** `resolveSitemapOrigin()` accepts only `futurexy.com.et` and
  `www.futurexy.com.et` over HTTPS and normalises both to
  `https://futurexy.com.et`. Every other value (localhost, preview, unrelated
  host, malformed URL, credentials, path, query) falls back to the canonical
  origin. The function never throws. The request `Host` header is not read.

### F-02 — Slugs became URL paths without validation

- **Severity:** Medium.
- **Original problem:** catalog and product slugs were interpolated directly
  into `/services/<slug>`, `/projects/<slug>` and `/products/<slug>`.
- **Exploitability:** Required write access to the product collection (admin
  role) or a change to the frontend catalog. A slug such as `../admin` would be
  normalised by the URL parser and could advertise a path the site does not
  serve, and control characters could break the XML.
- **Fix:** `normalizeSlug()` accepts only lowercase letters, digits and single
  hyphens, 1–80 characters, after trimming and lowercasing. Everything else is
  counted and dropped. `buildLoc()` re-checks the final URL: same origin, no
  query, no fragment, no repeated slashes. Duplicates collapse by final URL.

### F-03 — Invalid product dates crashed the request

- **Severity:** Medium (availability).
- **Original problem:** `new Date(updatedAt).toISOString()` throws `RangeError`
  for an invalid date. The response was a generic JSON 500, with the wrong
  content type for a sitemap.
- **Exploitability:** A single bad record set by an admin, or a corrupt date,
  broke the whole sitemap until the record changed. No attacker outside the admin
  surface could trigger it.
- **Fix:** `normalizeLastmod()` drops invalid, pre-2000 and future dates and keeps
  the URL. Static, service and project pages carry no `lastmod` at all, because
  nothing records a real edit date for them.

### F-04 — Unbounded database query and no protocol size strategy

- **Severity:** Medium.
- **Original problem:** every published product was loaded on each cache miss
  (`find({ status: 'published' }).select(...)` with no limit). No handling of the
  50,000 URL or 50 MB sitemap limits.
- **Exploitability:** Low without a large catalog. With one, repeated crawls or
  requests could raise memory and database load. The public cache
  (1 hour) and the general rate limiter reduce the effect.
- **Fix:** only `slug` and `updatedAt` are selected, sorted deterministically
  (`order`, `name`, `_id`), and the query is limited to the page capacity.
  `planSitemapPagination()` switches to a sitemap index above 50,000 URLs, with
  `/api/v1/sitemap-1.xml`, `/api/v1/sitemap-2.xml`, and so on. Each child is
  capped at 50,000 URLs. `renderUrlSet()` also refuses more than 50,000 entries
  and 50 MB.

### F-05 — Catalog import failure was hidden behind stale seed data

- **Severity:** Medium.
- **Original problem:** the controller imported
  `client/src/data/services.js` and `projects.js` inside `try/catch` blocks that
  ignored the error. A failure silently used `servicesSeed` (which still carries
  older slugs such as `pwa-development`) and an empty project list, while the
  response stayed 200.
- **Exploitability:** No attacker control. It was a deployment and correctness
  risk: a broken deployment could look like a small or outdated site forever.
- **Deployment check:** AletCloud runs the backend from the repository root
  (`DEPLOYMENT.md`), and the Dockerfile copies the whole repository, so
  `client/src/data/` is present. The import was verified from a real Node process
  in the test suite.
- **Fix:** imports moved to `catalog.js`. A failure now raises
  `SitemapCatalogError`, the controller logs it and returns 503 `Retry-After:
  300`. The response body contains no path or module name. The stale seed
  fallback is gone. `DEPLOYMENT.md` now states the repository-root requirement.

### F-06 — Missing `nosniff` on the XML response

- **Severity:** Low.
- **Original problem:** `Content-Type` was correct, but
  `X-Content-Type-Options: nosniff` was absent.
- **Exploitability:** Very low. Browsers could sniff the response if someone
  opened it directly. The API already sets this header globally through helmet.
- **Fix:** set explicitly on XML, 400 and 503 responses.

### F-07 — Error text could reach the client

- **Severity:** Low.
- **Original problem:** a thrown error reached `errorHandler`, which returns
  `error.message` outside production and logs the full error. For this endpoint
  the content type was also wrong.
- **Exploitability:** Information disclosure in non-production deployments only.
- **Fix:** the sitemap handles its own failures: generic 503 text, `Retry-After`,
  `no-store`, and a server-side log line with the reason.

### F-08 — Sitemap is served from a different host than the URLs it lists

- **Severity:** Informational.
- **Original problem:** the API host serves a sitemap whose URLs point at
  `futurexy.com.et`. Sitemap protocol expects a sitemap to list URLs on the same
  host as the sitemap.
- **Exploitability:** None. It is a discoverability limitation, not a
  vulnerability.
- **Status:** Not changed. The sitemap that `robots.txt` points to and that search
  engines should use is the static `https://futurexy.com.et/sitemap.xml`. The API
  endpoint is a secondary copy. If the API copy should be primary, put the API on
  a `futurexy.com.et` subpath through the same reverse proxy.

### Checked and found already safe

- The request `Host` header was never used to build URLs; that is now also
  asserted by a test and by the HTTP integration check.
- `escapeXml()` already escaped `&`, `<`, `>`, `"` and `'` correctly.
- `Content-Type: application/xml; charset=utf-8` was already correct.
- The route stays public: no authentication was added.
- The existing `apiLimiter` (400 requests / 15 minutes per IP) stays in place and
  does not block normal crawler traffic.

---

## C. Files Changed

| File | Change |
|---|---|
| `backend/src/modules/seo/sitemapBuilder.js` | New. Pure helpers: canonical origin resolution, slug validation, URL building, XML escaping and control-character removal, date normalisation, entry building and de-duplication, `<urlset>` and `<sitemapindex>` rendering, protocol limits, pagination planning. |
| `backend/src/modules/seo/catalog.js` | New. Loads the frontend catalog with an explicit `SitemapCatalogError`; documents the deployment dependency; no silent fallback. |
| `backend/src/modules/seo/sitemap.js` | Rewritten controller. Injected dependencies, canonical origin, bounded and paginated product query, 503/400 handling, cache and security headers, route-level page parsing. |
| `backend/src/routes/index.js` | Added `GET /api/v1/sitemap-:page.xml` for child sitemaps. The existing `/api/v1/sitemap.xml` route is unchanged. |
| `backend/tests/sitemap.test.mjs` | New. 29 checks, including a real HTTP request against the mounted route with an in-memory MongoDB. |
| `backend/package.json` | Added `test:sitemap`. |
| `DEPLOYMENT.md` | Added the sitemap section: static sitemap, repository-root requirement, `BACKEND_PUBLIC_URL`, canonical domain rule. |
| `SITEMAP_SECURITY_REPORT.md` | This report. |

No dependency was added, removed or upgraded.

---

## D. Security Improvements

1. **Fixed canonical domain.** Only `futurexy.com.et` (and its `www` form,
   normalised to apex) can appear in a `<loc>`. Unapproved hosts cannot influence
   the output, and the resolver cannot throw.
2. **Strict slug validation.** URL paths come only from validated slugs. Traversal,
   encoded separators, query strings, fragments, spaces, empty values and
   over-long values are dropped and counted.
3. **XML safety.** Illegal XML 1.0 control characters are removed, the five XML
   metacharacters are escaped, and the output is checked against the URL and byte
   limits before it is sent.
4. **Safe dates.** Only real, in-range, non-future dates become `<lastmod>`.
   Static pages never receive an invented date.
5. **Bounded database work.** Two indexed queries per cache miss, with a field
   projection and a hard limit. Over 50,000 URLs the endpoint switches to a
   paginated sitemap index.
6. **Honest failure.** A missing catalog or a database error returns 503 with
   `Retry-After` and no internal detail. The server log keeps the real reason.
7. **De-duplication.** Normalised URLs are unique, so a repeated slug cannot
   publish the same page twice.

---

## E. Test Results

All commands were executed in this workspace on 9 December 2026.

| Suite | Command | Result |
|---|---|---|
| Sitemap | `npm run test:sitemap -w backend` | 29 passed, 0 failed, 0 skipped |
| Environment | `npm run test:env -w backend` | 42 passed, 0 failed, 0 skipped |
| Security | `npm run test:security -w backend` | 72 passed, 0 failed, 0 skipped |
| Database TLS | `npm run test:db-tls -w backend` | 8 passed, 0 failed, 0 skipped (real TLS connection passed) |
| Dependency audit | `npm audit --omit=dev` | `found 0 vulnerabilities` |
| XML parser validation | PowerShell `[xml]` on generated output | `urlset parsed, urls=4` and `index parsed, sitemaps=2` |

Sitemap checks (29):

```
1. approved production SITE_URL resolves to the canonical HTTPS origin
2. an unapproved production domain falls back to the canonical origin
3. localhost is never used in production
4. malformed or unsafe environment values do not throw and fall back
5. a Vercel preview domain is rejected in production
5b. development may use a loopback origin, predictably
6. invalid service slugs are dropped, valid slugs are kept
7. invalid project slugs are dropped
8. invalid product slugs are dropped and valid ones are kept
15. every generated URL is canonical, without query or fragment
14. duplicate URLs collapse after normalisation
9. XML special characters are escaped
10. invalid XML control characters are removed
11. invalid product dates produce no lastmod
11b. an invalid product date drops only the date, not the URL
17. rendered XML follows the sitemap protocol
16. the 50,000 URL boundary is enforced and paginated
12. an empty product database still returns a valid sitemap
13a. a database count failure returns a generic 503
13b. a product query failure returns a generic 503
13c. an unavailable catalog fails loudly instead of returning an empty sitemap
the request Host header cannot change the sitemap domain
the product query is bounded to the remaining page capacity
a catalog over 50,000 URLs returns a sitemap index
an index without BACKEND_PUBLIC_URL fails safely
page 2 returns only the remaining product URLs
invalid page numbers are rejected
the frontend catalog imports from the backend deployment
the mounted route serves a valid sitemap over HTTP
```

The last check boots the real app on an in-memory MongoDB, requests
`/api/v1/sitemap.xml` over HTTP, and asserts status 200, XML content type,
`nosniff`, public cache, canonical URLs and the absence of localhost, `127.0.0.1`
or `vercel.app` in any `<loc>`. It also requests `/api/v1/sitemap-1.xml`
(200, `<urlset>`) and `/api/v1/sitemap-abc.xml` (400), which proves the child
route parses its page number from the path and rejects anything else.

Not tested:

- The 50 MB byte guard, because no 50 MB fixture was generated. The URL limit and
  the byte check are in the same rendering function.
- The live deployment, DNS and reverse proxy behaviour.

---

## F. Remaining Risks

1. **Live deployment not exercised.** Everything was tested locally, including a
   real HTTP request, but not against the AletCloud host, its proxy or Atlas.
2. **Catalog import is a deployment dependency.** It works today because the
   deploy root is the repository root. A future deploy that ships only `backend/`
   would return 503 and log an error instead of publishing bad URLs. That is
   deliberate, but it is still a coupling.
3. **Cross-host sitemap (F-08)** is unchanged. The static sitemap at
   `https://futurexy.com.et/sitemap.xml` remains the one to submit.
4. **Sitemap index needs configuration.** Over 50,000 product URLs the endpoint
   needs `BACKEND_PUBLIC_URL`; without it the index path returns 503 by design.
5. **No sitemap-specific crawl verification.** Google and Bing were not asked to
   fetch the endpoint.
6. **Products in the frontend catalog.** Product pages are rendered from API data;
   the sitemap lists published products only. Deleted or unpublished products are
   excluded by the query, but a product can still be listed for up to one hour
   because of the public cache.

---

## G. Deployment Instructions

What to deploy:

- The whole backend: `backend/src/modules/seo/sitemapBuilder.js`,
  `backend/src/modules/seo/catalog.js`, `backend/src/modules/seo/sitemap.js`,
  `backend/src/routes/index.js`.
- The test file and report are not part of the runtime image but are safe to
  commit.
- No database migration, no frontend change, no new dependency.
- Keep the deployment root at the repository root. The catalog import needs
  `client/src/data/`. Do not change this to `backend/` alone.

Environment variables to check on AletCloud:

| Variable | Expected | Why |
|---|---|---|
| `NODE_ENV` | `production` | Enables production validation and HSTS |
| `SITE_URL` | `https://futurexy.com.et` | Preferred canonical origin (only this host is accepted) |
| `CLIENT_URL` | `https://futurexy.com.et` | Secondary canonical source in the allowlist |
| `BACKEND_PUBLIC_URL` | `https://future-xy.app.aletcloud.com` | Needed only if the catalog passes 50,000 URLs, for child sitemaps |
| `TRUST_PROXY` | reverse-proxy hop count | Required in production |
| `MONGODB_URI` | `mongodb+srv://...` | TLS; already required |

After deploy, check:

1. `GET https://future-xy.app.aletcloud.com/api/v1/sitemap.xml` returns 200,
   `Content-Type: application/xml; charset=utf-8`, `X-Content-Type-Options:
   nosniff`, `Cache-Control: public, max-age=3600`.
2. Every `<loc>` starts with `https://futurexy.com.et/`.
3. `GET https://future-xy.app.aletcloud.com/api/v1/sitemap-1.xml` returns 200
   (only meaningful when the index is active).
4. No `<loc>` contains `localhost`, `127.0.0.1` or `vercel.app`.
5. The sitemap search engines should use is still
   `https://futurexy.com.et/sitemap.xml` (static, built with the client).

---

## H. Final Status

| Item | Status |
|---|---|
| Canonical domain enforcement | **Fixed and verified** (unit, controller and HTTP tests) |
| Slug and URL validation | **Fixed and verified** |
| XML escaping, control characters, dates | **Fixed and verified** |
| Product query bounds and sitemap index | **Fixed and verified** for the logic; the 50 MB byte guard is code-reviewed only |
| Catalog import reliability | **Fixed and verified locally**; live deployment not exercised |
| Error handling and headers | **Fixed and verified** |
| Live endpoint on AletCloud | **Not verified** — no deployment performed |

This report covers the sitemap controller and its direct dependencies only. It
does not establish that the FUTURE XY platform as a whole is secure.
