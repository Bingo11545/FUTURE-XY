# FUTURE XY — Service Pages SEO Implementation Report

Date: 9 December 2026
Site: https://futurexy.com.et
Scope: every digital service page, the sitemap, robots.txt, crawlable rendering and internal linking.

---

## 1. Summary

- 17 service pages now have their own canonical URL, unique title, meta description, keywords, H1, long-form content, FAQ section, breadcrumbs, structured data and sitemap entry.
- Service pages are prerendered to static HTML at build time, so a crawler that does not run JavaScript still receives the page content and the correct head tags.
- The sitemap is generated during the build from the same data that renders the pages, so a page and its sitemap entry cannot drift apart.
- Old service URLs from the earlier catalog redirect to the new canonical URLs on the client, and are excluded from the sitemap.
- No page was deleted, no design was replaced, and no new framework was introduced.

Not claimed: any ranking, traffic or indexing result. Those depend on Google and Bing crawling the deployed site.

---

## 2. What was built

### 2.1 Service data (single source of truth)

`client/src/data/services.js` holds the metadata for all 17 services: canonical slug, aliases, title, category, icon, card text, SEO title, meta description, keywords and curated related services.

`client/src/data/serviceContent/` holds the long-form page copy in five modules:

| File | Services |
|---|---|
| `development.js` | Website Development, Website Maintenance, Progressive Web Apps, React Mobile App Development |
| `search.js` | SEO, GEO, Local SEO, Google Business Profile Setup |
| `marketing.js` | Digital Marketing, Google Ads, Facebook Ads, Instagram Promotion |
| `social.js` | TikTok Promotion, Social Media Management |
| `software.js` | Telegram Bot Development, Chrome Extension Development, Electron Desktop App Development |

Both files are merged in `services.js`, so the page, the structured data, the sitemap and the prerender step read one record per service.

### 2.2 Service page template

`client/src/pages/ServiceDetailsPage.jsx` now renders, in order:

1. Breadcrumb: Home / Digital Services / service name.
2. H1 plus two introductory paragraphs.
3. Problems the service solves.
4. Features and deliverables.
5. Who needs the service.
6. How FUTURE XY delivers the work (4 steps).
7. Benefits and practical use cases.
8. Technology (only where the service has a defined stack).
9. Frequently asked questions (5 per service, visible text).
10. Call to action with Telegram, WhatsApp and the contact form.
11. Related services (4 curated links) and the full services index.

Every service keeps one H1 and a descending heading order (H1 → H2 → H3).

### 2.3 Metadata and structured data

`usePageMeta` writes title, description, keywords, robots, canonical, Open Graph and Twitter tags per route. The structured data graph now contains:

- `Organization` and `WebSite` (brand level).
- `WebPage` for the page itself.
- `BreadcrumbList` for navigation.
- `Service` with `areaServed: Ethiopia` where the page targets Ethiopia, and an `OfferCatalog` built from the visible deliverables.
- `FAQPage` built from the visible questions on the same page.

No ratings, reviews, prices, addresses or certifications are generated.

### 2.4 Crawlable rendering (prerender)

`client/scripts/prerender.mjs` runs after `vite build`. It server-renders each service route with `react-dom/server` (`client/src/prerender/entry-server.jsx`) and writes one file per page: `dist/services/<slug>/index.html`.

Each file contains the real page HTML plus a single set of title, description, canonical, Open Graph, Twitter and JSON-LD tags. `vercel.json` rewrites the 17 clean service URLs to those files and redirects `/services/<slug>/` to `/services/<slug>`. Client-side navigation and page refresh are unchanged.

The app boots with `createRoot`, which replaces the prerendered markup. It does not hydrate, so there is no mismatch to repair. Production builds always canonicalise to `https://futurexy.com.et`, including preview deployments.

---

## 3. Service page inventory

All URLs below return HTTP 200 from the built output, appear once in the sitemap, and declare the same URL as canonical. SEO titles include the `| FUTURE XY` suffix that the site appends.

| Service | URL | SEO title | Meta description | Canonical | Sitemap | Status |
|---|---|---|---|---|---|---|
| Website Development | /services/website-development | Website Development in Ethiopia \| FUTURE XY | FUTURE XY builds modern, responsive and professional websites for businesses, organizations and individuals in Ethiopia. Get a website designed for performance, usability and growth. | Same URL | Yes (0.9) | Done |
| Website Maintenance | /services/website-maintenance | Website Maintenance Services in Ethiopia \| FUTURE XY | Keep your website secure, updated and running smoothly with FUTURE XY website maintenance services. Get technical support, performance improvements and regular updates. | Same URL | Yes (0.9) | Done |
| Progressive Web Apps | /services/progressive-web-apps | Progressive Web App Development in Ethiopia \| FUTURE XY | Build fast, installable and responsive Progressive Web Apps with FUTURE XY. Deliver an app-like experience through the web with modern PWA technology. | Same URL | Yes (0.9) | Done |
| SEO | /services/seo | SEO Services in Ethiopia \| Search Engine Optimization \| FUTURE XY | Improve your website's search visibility with FUTURE XY SEO services. Get technical SEO, keyword research, on-page optimization and content improvements. | Same URL | Yes (0.9) | Done |
| Generative Engine Optimization | /services/generative-engine-optimization | Generative Engine Optimization (GEO) Services \| FUTURE XY | Improve your digital presence for AI-powered search and answer engines with FUTURE XY Generative Engine Optimization services. | Same URL | Yes (0.9) | Done |
| Local SEO | /services/local-seo | Local SEO Services in Ethiopia \| FUTURE XY | Help customers discover your business in local search results with FUTURE XY Local SEO services. Improve local visibility, business information and location-based search presence. | Same URL | Yes (0.9) | Done |
| Google Business Profile Setup | /services/google-business-profile-setup | Google Business Profile Setup in Ethiopia \| FUTURE XY | Set up and optimize your Google Business Profile with FUTURE XY. Improve your business information, local presence and visibility on Google Search and Maps. | Same URL | Yes (0.9) | Done |
| Digital Marketing | /services/digital-marketing | Digital Marketing Services in Ethiopia \| FUTURE XY | Grow your online presence with FUTURE XY digital marketing services, including online advertising, social media marketing, campaign management and digital strategy. | Same URL | Yes (0.9) | Done |
| Google Ads Management | /services/google-ads-management | Google Ads Management Services in Ethiopia \| FUTURE XY | Reach potential customers through Google advertising with FUTURE XY. Get campaign setup, keyword targeting, ad optimization and performance monitoring. | Same URL | Yes (0.9) | Done |
| Facebook Ads | /services/facebook-ads | Facebook Ads Management in Ethiopia \| FUTURE XY | Promote your business with Facebook advertising services from FUTURE XY. Get campaign setup, audience targeting, ad optimization and performance monitoring. | Same URL | Yes (0.9) | Done |
| Instagram Promotion | /services/instagram-promotion | Instagram Promotion Services in Ethiopia \| FUTURE XY | Improve your Instagram business visibility with FUTURE XY Instagram promotion and advertising services. Reach relevant audiences and promote your brand. | Same URL | Yes (0.9) | Done |
| TikTok Promotion | /services/tiktok-promotion | TikTok Promotion Services in Ethiopia \| FUTURE XY | Promote your brand and content through TikTok marketing services from FUTURE XY. Explore campaign planning, advertising and audience targeting. | Same URL | Yes (0.9) | Done |
| Social Media Management | /services/social-media-management | Social Media Management Services in Ethiopia \| FUTURE XY | Manage and grow your business social media presence with FUTURE XY. Get content planning, publishing, account management and social media strategy. | Same URL | Yes (0.9) | Done |
| Telegram Bot Development | /services/telegram-bot-development | Telegram Bot Development Services in Ethiopia \| FUTURE XY | Automate workflows and improve Telegram interactions with custom Telegram bot development from FUTURE XY. Build bots for business, customer support and automation. | Same URL | Yes (0.9) | Done |
| React Mobile App Development | /services/react-mobile-app-development | React Mobile App Development Services \| FUTURE XY | Build modern mobile applications with FUTURE XY React development services. Create responsive mobile experiences with maintainable application architecture. | Same URL | Yes (0.9) | Done |
| Chrome Extension Development | /services/chrome-extension-development | Chrome Extension Development Services \| FUTURE XY | Develop custom Chrome extensions with FUTURE XY. Build browser tools, productivity extensions, workflow automation and custom browser experiences. | Same URL | Yes (0.9) | Done |
| Electron Desktop App Development | /services/electron-desktop-app-development | Electron Desktop App Development Services \| FUTURE XY | Build cross-platform desktop applications with FUTURE XY Electron development services. Create modern desktop software for Windows, macOS and Linux. | Same URL | Yes (0.9) | Done |

Total service pages optimised: **17**.

### 3.1 URL changes and redirects

Seven services moved from an earlier slug to the requested URL. Old URLs stay reachable and forward to the canonical page in the browser; they are not in the sitemap.

| Old URL | Canonical URL |
|---|---|
| /services/pwa-development | /services/progressive-web-apps |
| /services/mobile-app-development | /services/react-mobile-app-development |
| /services/google-business-profile | /services/google-business-profile-setup |
| /services/instagram-boost | /services/instagram-promotion |
| /services/tiktok-boost | /services/tiktok-promotion |
| /services/desktop-application-development | /services/electron-desktop-app-development |
| /services/facebook-ads-boost | /services/facebook-ads |

These are client-side forwards. If permanent server redirects are required for an old URL that received links, add a 301 rule for it in `vercel.json`.

---

## 4. Sitemap

File: `client/public/sitemap.xml`, regenerated on every build by `client/scripts/generate-sitemap.mjs` (`prebuild`).

Public sitemap URL: **https://futurexy.com.et/sitemap.xml**

31 URLs:

| Group | URLs | Priority |
|---|---:|---|
| Homepage | 1 | 1.0 |
| Service pages | 17 | 0.9 |
| About, Contact | 2 | 0.8 |
| Services index, Projects, Products, project and product pages | 6 | 0.7 |
| Legal pages (privacy, cookies, terms) | 3 | 0.3 |

- Every `<loc>` is an absolute HTTPS URL.
- Every entry has `<lastmod>`, taken from the last git commit date of the file that owns the content. No date is invented for a file with no history.
- `<changefreq>` and `<priority>` are included as supplementary metadata only. They are not treated as ranking signals by Google.
- Excluded: admin, dashboard, login, register, private routes, API paths, `noindex` pages, redirecting legacy URLs and duplicates.
- The generator refuses a non-production value for `SITE_URL` (localhost, `*.vercel.app`, staging or dev hosts) and fails the build instead of publishing a sitemap with the wrong domain.

---

## 5. robots.txt

File: `client/public/robots.txt`, generated with the sitemap.

```
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /dashboard/
Disallow: /api/
Disallow: /login/
Disallow: /register/
Disallow: /private/

Sitemap: https://futurexy.com.et/sitemap.xml
```

Public service pages and all CSS and JavaScript assets are allowed. `robots.txt` is not used as access control; the admin area is protected by authentication.

---

## 6. Internal linking

- Homepage → Services (9 cards, rendered as real links) → service page.
- Service page → 4 curated related services, the services index and the contact page.
- Breadcrumb on every service page: Home / Digital Services / service.
- Footer keeps the service links it already had.
- Curated pairs implemented: Website Development → SEO, PWA, Maintenance; SEO → Local SEO, GEO, Google Business Profile Setup; Digital Marketing → Google Ads, Facebook Ads, Instagram, Social Media Management; Telegram Bot → Website Development and desktop development; React Mobile App → Website Development and Electron; Chrome Extension → Website Development.

Link text is the service name, not "click here". All links are `<a href>` output from React Router, so they are in the HTML.

---

## 7. Validation performed

| Check | Result |
|---|---|
| Client production build (`SITE_URL=https://futurexy.com.et npm run build -w client`) | Passed |
| Prerender step | 17 service pages written |
| `node scripts/check-service-seo.mjs` | 17/17 pages passed, 0 failures |
| Unique title and meta description per service | Passed (no duplicates) |
| Exactly one H1 per service page | Passed |
| Canonical equals sitemap URL | Passed |
| JSON-LD parses and contains Organization, WebSite, WebPage, BreadcrumbList, Service, FAQPage | Passed |
| Duplicate sitemap URLs / non-HTTPS URLs / private paths / legacy URLs | None found |
| Sitemap XML structure (`<urlset>`, balanced `<url>` tags) | Valid |
| robots.txt sitemap URL and asset access | Passed |
| All 31 sitemap URLs requested from the build output | 31 × HTTP 200 |
| Legacy URL `/services/pwa-development` | HTTP 200, client redirect to canonical |
| Admin and private paths in sitemap | None |
| Service page rendered in the browser at 390 px width | React mounted, no console errors, no horizontal overflow |

Not verified here:

- Response headers and rewrites on the live Vercel deployment, because no deploy was performed.
- Google or Bing rendering, indexing or ranking.
- Core Web Vitals numbers. The client bundle is 495 kB (152 kB gzipped) before prerender, and no field data was measured.
- Product pages in the sitemap: they come from the published product list, or from the seeded catalog when the API is not reachable during the build.

---

## 8. Files created or modified

Created:

- `client/src/data/serviceContent/index.js`
- `client/src/data/serviceContent/development.js`
- `client/src/data/serviceContent/search.js`
- `client/src/data/serviceContent/marketing.js`
- `client/src/data/serviceContent/social.js`
- `client/src/data/serviceContent/software.js`
- `client/src/prerender/entry-server.jsx`
- `client/scripts/prerender.mjs`
- `scripts/check-service-seo.mjs`
- `SEO_IMPLEMENTATION_REPORT.md`

Modified:

- `client/src/data/services.js` — 17 services, required slugs, titles, descriptions, keywords, related links, aliases.
- `client/src/pages/ServiceDetailsPage.jsx` — full page template, FAQ section, related services, legacy-slug forwards.
- `client/src/seo/structuredData.js` — `Service` node with service area and deliverable catalog, new `faqPageNode`.
- `client/src/styles/globals.css`, `client/src/styles/responsive.css` — 4-column related grid at wide widths, 2 columns and 1 column below.
- `client/scripts/generate-sitemap.mjs` — priority scale from the brief.
- `client/package.json` — `build` runs the prerender step.
- `vercel.json` — service-page rewrite, trailing-slash redirect.
- `backend/src/modules/seo/sitemap.js` — service priority 0.9 to match the same scale.
- `.gitignore` — `.prerender/` build workspace.

Page content is unchanged where it was already accurate; the earlier short service copy was expanded, not replaced with claims.

---

## 9. Manual actions required

1. Set `SITE_URL=https://futurexy.com.et` in the Vercel project environment variables (all environments that build the site). The build stops if the value is missing or is not a production HTTPS origin.
2. Redeploy the site. The deploy rebuilds the sitemap and the 17 prerendered service pages.
3. After the deploy, open these and confirm they load:
   - https://futurexy.com.et/sitemap.xml
   - https://futurexy.com.et/robots.txt
   - https://futurexy.com.et/services/website-development
4. View source on one service URL and confirm the `<title>`, canonical and JSON-LD are in the HTML, not only in the rendered DOM.
5. Submit the sitemap in Google Search Console (section 10).
6. Submit the sitemap in Bing Webmaster Tools (section 10).
7. Optional: for any legacy URL that collected external links, add a permanent 301 in `vercel.json` instead of relying on the client-side forward.

---

## 10. Sitemap submission

Exact sitemap URL:

```
https://futurexy.com.et/sitemap.xml
```

### Google Search Console

1. Open https://search.google.com/search-console and select the `futurexy.com.et` property (the domain property, or the URL-prefix property for `https://futurexy.com.et/`).
2. In the left menu, open **Indexing → Sitemaps**.
3. In "Add a new sitemap", enter `sitemap.xml` (the domain part is already filled in).
4. Click **Submit**.
5. Confirm the status reads "Success" and that 31 URLs were discovered. Discovery can take a day or longer.
6. Use **URL Inspection** on `https://futurexy.com.et/services/website-development` and request indexing for the service pages you want crawled first.
7. Check **Settings → Crawl stats** and **Indexing → Pages** after a few days to see which service URLs are indexed and which are excluded.

### Bing Webmaster Tools

1. Open https://www.bing.com/webmasters and sign in.
2. Add the site `https://futurexy.com.et` (import from Google Search Console is the fastest route if both accounts are yours).
3. Open **Sitemaps** in the left menu.
4. Enter `https://futurexy.com.et/sitemap.xml` and submit.
5. Confirm the sitemap is listed as processed and check **Site Explorer** for the submitted URLs.
6. The existing Bing verification meta tag in `client/index.html` and `BingSiteAuth.xml` remain in place for site verification.

After the first crawl, re-check:

- Sitemap status in both tools.
- Pages excluded with a reason, especially "Crawled – currently not indexed" or "Duplicate, Google chose different canonical".
- That the canonical URL Google reports for a service page matches the sitemap URL.

---

## 11. Known limitations

- **No live verification.** The work was built and checked locally. The Vercel rewrite, headers and live HTTP status of the service URLs must be confirmed after the deploy.
- **Prerendered HTML is replaced on load.** The browser still boots the full React app, which replaces the static markup. Crawlers that do not run JavaScript read the prerendered HTML; crawlers that run JavaScript see the same content after the app mounts.
- **No indexing or ranking guarantee.** Submitting a sitemap and fixing crawlability does not guarantee indexing, positions or traffic.
- **Blog and updates pages are not in the sitemap.** `/updates` exists but is not part of the requested scope, and it was left out rather than listed without verification.
- **No image alt audit for service pages.** Service pages use icons and text only, so no content images are shipped on those routes.
- **Legacy URLs forward on the client.** A crawl of an old URL returns the app shell with an HTTP 200 and a client redirect. Server 301s need the manual step in section 9.
