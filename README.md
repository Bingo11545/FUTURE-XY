# FUTURE XY

Digital technology company platform: a public website, a private admin dashboard and a REST API in
one npm-workspaces monorepo. JavaScript only — no TypeScript.

FUTURE XY operates two divisions:

- **Division A — Digital Services:** websites, maintenance, PWAs, SEO, digital marketing, Google
  Business Profile, Google Ads, Telegram bots, Facebook/Instagram/TikTok boosts.
- **Division B — Digital Products & Subscriptions:** Telegram Premium, Telegram Stars, TikTok Coins
  and an internet + airtime bundle, sold as **purchasing assistance** (not as an official partner of
  any provider).

## Status

| Area | State |
| --- | --- |
| Monorepo, workspaces, env config, scripts | Done |
| Shared package (constants, statuses, validators, schemas, API envelope, UI components, tokens) | Done |
| Express API: auth, services, products, offers, orders, contacts, dashboard | Done |
| MongoDB models: Admin, Service, Product, Offer, Order, ContactMessage, WebsiteSettings | Done |
| Admin auth (bcrypt, HttpOnly cookie, rate limit, no registration) | Done |
| Public site: Home, Digital Services + service pages (static data), Digital Products + product pages, About, Contact, 404 | Done |
| Official contacts & social links (footer, header, floating dock, community section, settings page) | Done |
| Admin: login, dashboard, services CRUD, products CRUD (packages/pricing), orders, offers, messages | Done |
| Portfolio and Blog modules | **Next phase** (not in the navigation until they exist) |
| Direct online payment | Backend is prepared; checkout is not enabled |

Empty states are real: nothing is hardcoded when it belongs in the database.

## Structure

```
future-xy/
├── client/    React + Vite public website   (http://localhost:5173)
├── admin/     React + Vite dashboard        (http://localhost:5174)
├── backend/   Express + Mongoose API        (http://localhost:5000/api/v1)
└── shared/    @futurexy/shared — constants, utils, schemas, components, tokens
```

## Business rules encoded in the product

- **Telegram is the order channel.** Every product page saves a **pending** order and then opens
  `https://t.me/h1webdevlopment` with the product, package, price and reference pre-filled. Opening
  Telegram does not confirm anything: the dashboard status does.
- **No credentials.** The UI and API never ask for card details, Telegram passwords or TikTok
  passwords, and never store payment credentials.
- **Availability is explicit.** Products carry `available | limited | on-request | unavailable`, and
  terms/delivery text is editable per product. The internet bundle ships with conditions that must be
  verified with the provider before publishing.
- **Prices live in MongoDB**, never in components. Packages have optional prices; an empty price
  renders “Contact for price”.

## Digital Services are frontend data

The fourteen services are defined in `client/src/data/services.js` and rendered directly — no API
request, no loading state, no error state. The section keeps working if the backend is down. Product
catalog, orders, contacts, authentication and settings remain API-driven; the dashboard's service
counters still read the backend catalog, but the public service pages do not.

Portfolio case studies follow the same rule: `client/src/data/projects.js` is the single source of
truth. Adding a project there publishes its card on `/projects` and the homepage, its
`/projects/<slug>` page and its sitemap entry. Only delivered work and verifiable outcomes belong in
that file; a real screenshot is optional via `image`.

## Official contact channels

Centralised in `shared/src/constants/socialLinks.js` and editable in
**Dashboard → Social Settings** (stored in MongoDB, with the shared values as defaults/fallback):

| Channel | URL |
| --- | --- |
| Telegram support | `https://t.me/h1webdevlopment` |
| WhatsApp | `https://wa.me/251935224855` |
| Telegram group | `https://t.me/FUTUREXY01` |
| Telegram channel | `https://t.me/FUTUREXY0` |
| TikTok | `https://www.tiktok.com/@futurexy0` |
| X (Twitter) | `https://x.com/futurexy8t` |
| Facebook | `https://web.facebook.com/people/Futurexy/61596711419287/` |

Every link opens in a new tab with `rel="noopener noreferrer"` and an accessible label. `GET
/settings/public` returns only enabled links marked for the site; support (Telegram/WhatsApp) is kept
separate from the group, channel and social profiles.

## Technologies

React 18 · Vite 6 · React Router 6 · Express 4 · Mongoose 8 · MongoDB · JWT in an HttpOnly cookie ·
Helmet · express-rate-limit · bcryptjs.

## Installation

```bash
npm install
cp .env.example .env      # then edit the values
npm run dev               # api + website + dashboard together
```

Individual processes: `npm run backend`, `npm run client`, `npm run admin`.

### Environment

All variables live in the repository root `.env` (see `.env.example`). Required in production:
`MONGODB_URI`, `CLIENT_URL`, `ADMIN_URL`, `SESSION_SECRET` (24+ chars), `COOKIE_SECRET`.
`ADMIN_EMAIL` / `ADMIN_PASSWORD` seed the first admin.

### MongoDB

Set `MONGODB_URI` to MongoDB Atlas (or a local `mongod`). Without it, development starts a temporary
**in-memory** MongoDB and seeds it — convenient, but the data resets on restart.

Seed content (admin, 11 services, 4 products, 1 offer, site settings) is created on first boot and by
`npm run seed`. Existing records and owner-edited prices are never overwritten.

## Admin access

1. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` before the first start.
2. Start the backend; the account is created if missing.
3. Sign in at `http://localhost:5174` (sessions last 8 hours).

No registration endpoint exists.

## API

Base URL `/api/v1`, one envelope for every response:

```json
{ "success": true, "message": "Request successful", "data": {}, "pagination": null }
{ "success": false, "message": "Validation failed", "errors": [{ "field": "email", "message": "Enter a valid email address" }] }
```

### Public

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | API and database status |
| GET | `/services` | Published services (`page`, `limit`, `search`, `category`) |
| GET | `/services/:slug` | One service |
| GET | `/services/categories` | Categories in use |
| GET | `/products` | Published products (`category`, `featured`, `availability`, `search`) |
| GET | `/products/featured` | Featured products for the homepage |
| GET | `/products/:slug` | One product with its packages |
| GET | `/offers` | Active, non-expired promotional offers |
| POST | `/orders` | Save a pending order request (rate limited) |
| POST | `/contacts` | Contact form submission |
| GET | `/settings/public` | Public site settings |

### Admin (session cookie required)

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/login` · `/auth/logout` · GET `/auth/me` | Session |
| GET | `/admin/dashboard` | Counts, recent messages and orders |
| GET/POST/PUT/DELETE | `/admin/services` | Full service CRUD (`PATCH /admin/services/reorder`) |
| GET/POST/PUT/DELETE | `/admin/products` | Product CRUD incl. `packages[]`, pricing, availability |
| GET/POST/PUT/DELETE | `/admin/offers` | Offers with dates, activation and featuring |
| GET | `/admin/orders` | Order list (`status`, `search`, pagination) |
| PATCH | `/admin/orders/:id` | Status (`pending`, `confirmed`, `processing`, `completed`, `cancelled`) and admin notes |
| GET | `/admin/messages` · PATCH `/admin/messages/:id` | Contact inbox |

Order prices are always taken from the selected package in the database, never from the request body.

## Order flow

1. Customer opens `/products/:slug`.
2. Selects a package — the price and duration come from MongoDB.
3. Submits the order form (name, Telegram username, optional phone/email/note).
4. `POST /orders` stores it as **pending** and returns a reference such as `FXY-MWWXWMFG-Y4C`.
5. The browser opens Telegram with the order details pre-filled; the customer sends it.
6. Admin confirms/changes the status in **Dashboard → Orders**, adding internal notes.

The order record exists independently of Telegram, so nothing is lost if the customer does not send
the message. A direct online payment provider can be added later behind the same order model.

## Brand and assets

The official logo is `FUTURE XY Orbital Tech Logo.png` at the repository root, copied into
`client/src/assets/images/logo.png`, `client/public/logo.png`, `admin/src/assets/images/logo.png` and
`admin/public/logo.png`. It is used unchanged in the navbar, footer, admin login and sidebar, and as
the site icon/metadata image. On dark surfaces it is blended with `mix-blend-mode: screen` so the
original black artwork background disappears without altering the artwork.

Telegram contact everywhere: **@h1webdevlopment** (`https://t.me/h1webdevlopment`), centralised in
`shared/src/constants/products.js` and rendered through the shared `TelegramButton` component.

## Architecture

Request → router → middleware (auth, rate limit, validation, sanitisation) → controller → service →
Mongoose model. Controllers stay thin, business logic lives in `*.service.js`, and validation rules are
the same objects the React forms use.

Query safety: request bodies are sanitised (Mongo operator and dotted keys stripped) and list filters
only accept plain strings, so operator injection cannot reach a query.

## Deployment

Three independent deployments plus MongoDB Atlas:

1. **Backend** (Aletcloud or any Node host): `npm install`, start `npm start -w backend`. Set
   `NODE_ENV=production`, `MONGODB_URI`, `SESSION_SECRET`, `COOKIE_SECRET`, `CLIENT_URL`, `ADMIN_URL`.
2. **Client** (Vercel): deploy from repository root (uses root `vercel.json`: `npm run build -w client`, output `client/dist`) or set Root Directory to `client` (uses `client/vercel.json`). Set `VITE_API_URL` to `https://future-xy.app.aletcloud.com` (the default when it is empty). A local or HTTP value stops the build.
3. **Admin** (Vercel): set Root Directory to `admin` (uses `admin/vercel.json`: `cd .. && npm install`, `npm run build`, output `dist`), and set `VITE_API_URL` and `VITE_SITE_URL`.

Both frontends use one rule set in `shared/src/config/apiOrigin.js`: a production build never calls localhost, `127.0.0.1`, `0.0.0.0`, `*.local` or the dev ports 5173/5174, and a missing value falls back to the deployed API, not to the page host. Run `npm run test:config -w client` to check the rules.

In production the session cookie is `SameSite=None; Secure`, so both frontends must be served over
HTTPS and their exact origins listed in `CLIENT_URL` / `ADMIN_URL`.

## Search indexing

`client/public/sitemap.xml` and `client/public/robots.txt` are generated from real data by
`client/scripts/generate-sitemap.mjs`, which runs automatically on `prebuild` (`npm run sitemap -w
client` runs it on demand). The sitemap lists the static pages (including `/projects`), all fourteen
services, every project case study and every published product (`GET /products`, falling back to the
seeded catalog when the API is not running).

`SITE_URL` sets the origin used in `<loc>` and the robots.txt `Sitemap:` line (default
`https://futurexy.com.et`); set it before `npm run build -w client` so the deployed sitemap matches the
live domain.

Because the client is a client-rendered SPA:

- **Serving.** Every deep route must return `index.html`, otherwise a direct visit to
  `/services/local-seo` is a 404. `client/vercel.json` adds the catch-all rewrite Vercel needs for
  Vite SPAs; real files (`sitemap.xml`, `robots.txt`, hashed assets) are still served first. Vite dev
  and `vite preview` already fall back, so deep links work locally.
- **Meta tags.** Title, description, keywords, canonical and Open Graph tags are written by
  `usePageMeta` after hydration. Googlebot renders JavaScript, but link previews and most non-Google
  crawlers do not, and the delivered HTML contains only the defaults in `client/index.html`.
  Prerendering is what closes that gap:
  - build-time prerender of the known routes (`/`, `/services`, `/services/<slug>`, `/projects`,
    `/projects/<slug>`, `/about`, `/contact`); product pages are database-driven, so they need a
    runtime/edge render or a rebuild on publish, or
  - serving the public site from an SSR framework (Vite + Nitro/Vike, Astro, Next.js) and fetching
    products on the server.

Until one of those exists, the sitemap gets the URLs discovered, but per-page titles and descriptions
still depend on the crawler executing the app.

## Scripts

```bash
npm run dev       # all three apps
npm run client    # website only
npm run admin     # dashboard only
npm run backend   # API only
npm run build     # production build of both frontends
npm run seed      # create admin, services, products, offers and settings
```
