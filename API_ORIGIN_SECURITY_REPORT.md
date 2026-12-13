# FUTURE XY — Production API Origin Security Report

Date: 2026-12-13
Scope: site and admin API configuration, Vite build configuration, backend CORS, tests and build verification.
No business logic, UI or deployment was changed.

---

## 1. Root cause

`client/src/config/env.js` and `admin/src/config/env.js` read `VITEAPIURL`, `VITE_API_URL` or `VITE_API_BASE_URL`. When none was set, the API origin was `''`, so the API base URL became the relative path `/api/v1`.

The browser resolves a relative path against the page origin. In a production bundle opened on the Vite dev server, `http://127.0.0.1:5173/api/v1/...` was therefore the request target. Nothing rejected a local value either: a build with `VITE_API_URL=http://127.0.0.1:5173` was accepted and inlined.

The only feedback was a late hint after a 404 response. There was no fail-fast step at build time.

## 2. Files changed

| File | Change |
|------|--------|
| `shared/src/config/apiOrigin.js` (new) | One rule set: `PRODUCTION_API_ORIGIN`, `productionOriginProblem()`, `resolveApiOrigin()`, `assertProductionApiOrigin()` |
| `shared/package.json` | New `./config` export |
| `client/src/config/env.js` | Uses the shared rules; logs and throws on bad config; warns when the production default is used |
| `admin/src/config/env.js` | Same change for the admin |
| `client/vite.config.js` | Function config; production builds run the guard before bundling |
| `admin/vite.config.js` | Same change for the admin |
| `client/tests/api-origin.test.mjs` (new) | 8 tests, including a scan of the built bundle |
| `client/package.json` | `test:config` script |
| `.env.example`, `DEPLOYMENT.md`, `README.md` | Document the rules and the production default |

## 3. Environment variables

Accepted names, in order: `VITE_API_URL`, `VITE_API_BASE_URL`, `VITEAPIURL`. The value must be a bare origin.

- Development, no value: relative `/api/v1` through the Vite proxy. Local values are allowed.
- Production, no value: `https://future-xy.app.aletcloud.com` (the deployed API found in `DEPLOYMENT.md`).
- Production, value set: must be a public HTTPS origin. The build fails with `[env]` when the value uses HTTP, `localhost`, `127.0.0.1`, `0.0.0.0`, `::1`, `*.local`, `*.localhost`, the dev ports 5173/5174, a path, or is not a URL.

## 4. Security improvements

1. A production build cannot call a local address or a dev server.
2. A missing value goes to the real API, not to the page host, so no silent localhost redirect.
3. An invalid value stops the Vite build. A bad URL never reaches a bundle.
4. Runtime init throws with an `[env]` message if a bundle is loaded with bad config.
5. One shared module keeps the site, the admin and both builds in agreement.
6. `productionOriginProblem()` is a pure function, so the rules are testable without a browser.
7. Backend CORS was reviewed and needs no change: the allowlist comes from `CLIENT_URL`/`ADMIN_URL`, `credentials: true`, no wildcard, a disallowed origin gets 403, and a local origin is refused in production. CORS is not authentication: the API still checks the session cookie and roles on every admin route.

## 5. Test results (real output)

| Check | Result |
|-------|--------|
| `npm run test:config -w client` | 8/8 tests passed |
| `npm run test:security -w backend` | 72/72 checks passed |
| `npm run test:env -w backend` | 42/42 checks passed |
| `npm run test:sitemap -w backend` | 29/29 checks passed |
| `npm run test:db-tls -w backend` | 8/8 checks passed (real TLS connection) |

The client test suite covers: dev accepts localhost, dev empty stays relative, production rejects `127.0.0.1`, `localhost`, port 5173, `0.0.0.0`, `.local`, `.localhost`, HTTP and malformed values, missing config with no fallback fails, production uses the real backend, the build guard reads all three names, and the built bundle has no local API URL.

## 6. Build results

- `SITE_URL=https://futurexy.com.et npm run build -w client`: passed. Vite logged `Production API origin: https://future-xy.app.aletcloud.com`. Prerender wrote 17 service pages.
- Bundle scan: `client/dist/assets/*.js` contains no `http://localhost:`, `http://127.0.0.1`, `http://0.0.0.0`, `:5173` or `:5174`, and contains `future-xy.app.aletcloud.com`.
- `npm run build -w admin`: passed. The admin bundle has no local API URL and contains the production API origin.
- `VITE_API_URL=http://127.0.0.1:5173 npm run build -w client`: failed as intended, exit code 1, with `[env] VITE_API_URL must use https:// in production`.
- The failure without a fallback is covered by the test `production with no value and no fallback fails instead of guessing`, because the real build uses the discovered production origin by design.

## 7. Development check

- Site on `http://127.0.0.1:5173/`: HTTP 200.
- `http://127.0.0.1:5173/api/v1/health` through the Vite proxy: HTTP 200.
- `POST /api/v1/contacts` with an empty body through the proxy: HTTP 422 (validation), so the route is reachable.
- CORS with `Origin: http://127.0.0.1:5173`: `Access-Control-Allow-Origin: http://127.0.0.1:5173`.
- CORS with `Origin: https://evil.example`: HTTP 403.

Local development still works. Both dev servers were stopped after the check.

## 8. Remaining risks

1. I have no Vercel or AletCloud access. I could not see which `VITE_API_URL` is stored in the Vercel projects, and I could not rebuild or inspect the live site. If an old deployment still holds `http://127.0.0.1:5173`, it must be changed and redeployed; the new code only protects builds made after this change.
2. The live production page, live API calls, admin login, contact form and newsletter were not exercised. The dev checks above only prove the code path.
3. CORS protects browsers, not direct clients. API authentication and authorization remain the real control.
4. A future variable name other than the three accepted names is ignored. A new name must be added to `API_ORIGIN_ENV_NAMES`.

## 9. Deployment steps

1. In the Vercel project for the site, set `VITE_API_URL=https://future-xy.app.aletcloud.com`. Also set `VITE_SITE_URL=https://futurexy.com.et`.
2. In the Vercel project for the admin, set `VITE_API_URL=https://future-xy.app.aletcloud.com` and `VITE_SITE_URL=https://futurexy.com.et`.
3. Remove any old variable named `VITEAPIURL` or `VITE_API_BASE_URL` if it points at a local host.
4. Redeploy both frontends. The build log must show `[vite] Production API origin: https://future-xy.app.aletcloud.com`.
5. In the browser, open `https://futurexy.com.et`, open DevTools → Network, and confirm that `/api/v1/...` requests go to `future-xy.app.aletcloud.com`.
6. Confirm that the AletCloud backend has `CLIENT_URL=https://futurexy.com.et` and `ADMIN_URL=https://future-xy-9ya.vercel.app`, then restart it if either value changed.
7. Sign in to the admin once and send one test contact message to confirm the API and CORS still work.

## 10. Next check after deploy

Run `npm run test:config -w client` again after `npm run build -w client`, and confirm the bundle scan passes against the deployed build.
