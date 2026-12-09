# FUTURE XY — Security Audit Report

Date: 2026-12-09
Scope: repository `FUTURE-XY` (website, API, admin dashboard, shared package, deployment config) plus read-only checks against the live sites.
Auditor: application security review (code inspection, dependency scan, authenticated test suite, live header and access checks).

---

## 1. Executive summary

The codebase is already hardened far beyond a typical small business stack. It has
a real authorisation model, a server-side session registry, a request firewall, an
IP block list, a tamper-evident audit chain, and a 72-check automated security
suite that boots the actual app against an in-memory database.

This audit found **no critical authentication bypass, no SQL/NoSQL injection path,
no IDOR, and no exposed secret** in the reviewed code. It did find **outdated
dependencies with published CVEs**, and several authorisation and robustness gaps
that are now fixed:

| ID | Severity | Issue | Status |
|----|----------|-------|--------|
| F-01 | Critical | MongoDB driver (via `mongoose@8.9.5`) has two published CVEs: SRV redirect and cross-request reply exposure | Fixed and verified |
| F-02 | High | `react-router@6.28.1` has published CVEs: open redirect, ReDoS, hydration constructor injection | Fixed and verified |
| F-03 | Medium | Bulk export of customer messages and newsletter subscribers was allowed with a read permission; the `data.export` permission existed but was unused | Fixed and verified |
| F-04 | Medium | `requestFirewall` did not handle a rejected settings read, so a database error could hang requests (fail-open DoS) | Fixed and verified |
| F-05 | Medium | Health/readiness probes sent by `curl` or monitoring agents were treated as scanners and could be auto-blocked | Fixed and verified |
| F-06 | Low | Admin post-login redirect accepted `/\evil.example` (protocol-relative bypass) | Fixed and verified |
| F-07 | Low | CORS rejection message disclosed which environment variables the deployment trusts | Fixed and verified |
| F-08 | Low | No MFA for administrators | Open (documented) |
| F-09 | Low | Rate limits and progressive delays live in process memory only | Open (documented) |
| F-10 | Low | Newsletter unsubscribe accepts a plain email address, so anyone can unsubscribe a known address | Open (business decision) |
| F-11 | Info | Cloudinary credentials are read from env but no upload endpoint exists | Not applicable |

Live checks confirmed: unauthenticated admin API calls return `401`, a
non-allowlisted origin is refused with `403`, the allowlisted admin origin gets a
correct credentialed CORS response, security headers are present on both
frontends and on the API, source maps return `403`, and the admin bundle contains
no secrets.

**Final status: security improvements completed, further review required.**
No known critical or high vulnerability remains in the tested scope after the
fixes below, but this is not a claim that the system is invulnerable.

---

## 2. Architecture overview (as discovered in the code)

| Layer | What is actually used |
|-------|-----------------------|
| Public website | React 18 + Vite 6 SPA (`client/`), client-side router (`createBrowserRouter`), hosted on Vercel at `https://futurexy.com.et` |
| Admin dashboard | React 18 + Vite 6 SPA (`admin/`), separate Vercel deployment at `https://future-xy-9ya.vercel.app`, `noindex` |
| API | Express 4 (`backend/`), JSON only, mounted at `/api/v1`, hosted on `https://future-xy.app.aletcloud.com` (found in the production bundle) |
| Database | MongoDB via Mongoose. `MONGODB_URI` in production; in-memory MongoDB only in development/tests |
| Auth | Email + bcrypt (cost 12) password, JWT (HS256, issuer/audience pinned) stored in an `HttpOnly` cookie `fxy_session`, backed by an `AdminSession` row. `jti` must match a live, unrevoked, unexpired, non-idle session |
| Authorisation | Role → permission map (`security/permissions.js`), per-route `requirePermission`, `requireOwner` for destructive work. The backend is the only source of truth; the frontend hides controls only for UX |
| Roles | `owner`, `admin`, `editor`, `support`, `viewer` |
| Session lifetime | 8 h configurable, idle timeout 120 min configurable, per-session revocation, password change bumps `tokenVersion` and revokes every session |
| Email | Nodemailer over SMTP, central footer, retry on transient errors |
| File uploads | None. No multer/busboy route and no Cloudinary call |
| Shared package | `shared/` used by both frontends and the API for constants, schemas, validation and response envelope |
| Deployment | Two static Vercel projects plus one Node API host. Rewrites and security headers are in `vercel.json` (root), `client/vercel.json`, `admin/vercel.json` |

Public write endpoints: contact form, newsletter subscribe/verify/unsubscribe,
order creation, analytics track. All are rate limited, validated and sanitised.

---

## 3. Method

1. Read the backend request pipeline in order (`app.js` → security middleware →
   routes → controllers → services → models).
2. Read both frontends: routing, auth state, API client, rendering, build config.
3. Dependency scan: `npm audit --omit=dev`.
4. Secret scan: `node scripts/check-secrets.mjs` (255 files) and manual review of
   tracked files and `.env`/`.env.*` handling.
5. Live read-only checks with `curl`: headers, unauthenticated admin API, CORS
   preflight, rate-limit headers, source-map and bundle inspection.
6. Automated regression suite: `npm run test:security` (boots the real app on an
   in-memory MongoDB, seeds five roles, exercises auth, RBAC, IDOR, CSRF/CORS,
   firewall, blocks, sessions, audit chain and rate limits).
7. Rebuild both frontends after the dependency upgrades.

Not performed: destructive or load tests, authenticated testing against
production with real accounts, ZAP baseline (no authorised staging target),
Vercel dashboard settings review (no access), and database-level penetration
testing.

---

## 4. Detailed findings

### F-01 — Vulnerable MongoDB driver through `mongoose@8.9.5` (Critical)

- **Where:** `backend/package.json` (`mongoose ^8.9.5`, resolving to 8.19.x, which
  bundles `mongodb` inside the vulnerable range).
- **Advisories:** GHSA-qmhq-mh7j-xr7c (SRV validation can redirect database
  traffic outside the expected domain) and GHSA-77w5-j825-v4qm (timeout can
  expose other users' database replies).
- **Why it matters:** The second advisory can leak data between pooled requests.
  The first becomes dangerous if an attacker can influence DNS records, because
  the driver trusts the SRV response.
- **Attack scenario:** An attacker who can answer for the `_mongodb._tcp` SRV
  record, or a compromised network peer, redirects the driver to a database they
  control. The application would then send queries and credentials there.
- **Impact:** Possible credential and data exposure. High trust boundary crossing.
- **Fix:** Upgraded to `mongoose@^9.13.3`. No API changes were needed; the suite
  and both builds pass. Mongoose 9 prints a deprecation warning for
  `findOneAndUpdate(..., { new: true })`; this is cosmetic and does not change
  behaviour.
- **Status:** Fixed.
- **Verification:** `npm audit --omit=dev` now reports `found 0 vulnerabilities`.
  72/72 security checks pass, both frontends build.

### F-02 — Vulnerable `react-router@6.28.1` (High)

- **Where:** `client/package.json` and `admin/package.json` (`react-router-dom ^6.28.1`).
- **Advisories:** GHSA-wrjc-x8rr-h8h6 (open redirect via backslash in `Link` and
  `useNavigate`), GHSA-x8j4-g9rr-8j87 (ReDoS in `matchPath`/`matchRoutes`),
  GHSA-337j-9hxr-rhxg (constructor injection in SSR hydration; this app is not
  SSR, so that one was not reachable).
- **Why it matters:** The admin app is a high-value target. A redirect gadget can
  be chained with a phishing page that looks like the dashboard.
- **Attack scenario:** A crafted in-app link or a URL that the router normalises
  differently from the browser sends a signed-in administrator to an attacker
  page.
- **Impact:** Credential phishing on an administrator.
- **Fix:** Upgraded both apps to `react-router-dom@^7.18.7`. The code uses only
  `createBrowserRouter`, `RouterProvider`, `Navigate`, `Outlet`, `Link`,
  `NavLink`, `useLocation`, `useNavigate`, `useParams` and `useSearchParams`,
  which are all supported in v7.
- **Status:** Fixed.
- **Verification:** client and admin production builds succeed; `npm audit`
  reports zero vulnerabilities.

### F-03 — Bulk personal-data export gated by a read permission (Medium)

- **Where:** `backend/src/routes/index.js` (contact CSV export) and
  `backend/src/modules/newsletter/newsletter.admin.routes.js` (subscriber CSV
  export).
- **Before:** `GET /api/v1/admin/messages/export` required `messages.view`;
  `/admin/newsletter/export` required `newsletter.view`. The `data.export`
  permission was defined and never used.
- **Why it matters:** Being allowed to open one customer record is not the same
  as downloading the whole table. With `messages.view`, a `support` account
  could pull every customer name, email and phone number, and the newsletter
  list, with one request.
- **Attack scenario:** A low-privilege support account (or a stolen support
  cookie) downloads the full customer database. Volume makes this easy to hide.
- **Impact:** Mass personal-data disclosure and privacy/regulatory exposure.
- **Fix:** Both routes now require `PERMISSIONS.DATA_EXPORT`. `owner` and `admin`
  keep it; `editor`, `support` and `viewer` do not. This matches the existing
  permission model.
- **Status:** Fixed.
- **Verification:** New tests added and passing: support can list messages (200),
  support cannot export messages (403), support cannot export subscribers (403),
  owner can export (200).

### F-04 — Unhandled rejection in `requestFirewall` (Medium)

- **Where:** `backend/src/middleware/security.js:88-96`.
- **Before:** `requestFirewall` awaited `getSecuritySettings()` with no
  try/catch. Express 4 does not catch rejected promises in middleware, so a
  settings read failure left the request open until the socket timeout, and
  produced an unhandled rejection that can take a process down.
- **Why it matters:** Fail-open availability bug in the security layer itself.
- **Attack scenario:** Load or a database blip triggers the failing read while an
  attacker floods the API. Connections pile up and the process restarts.
- **Impact:** Denial of service.
- **Fix:** The settings read is wrapped; on failure it logs and continues with
  empty defaults, so the remaining cheap checks still run.
- **Status:** Fixed.
- **Verification:** Syntax check, full security suite and both builds pass.

### F-05 — Monitoring agents could be auto-blocked (Medium)

- **Where:** `backend/src/middleware/security.js:215`.
- **Before:** Only `/api/v1/health` was excluded from bot detection. Uptime
  monitors commonly send `curl/` or `python-requests`, which match the scanner
  user-agent list, and repeated detections escalate to a temporary IP block.
- **Why it matters:** The firewall can block the service that is supposed to
  alert you when the service is down.
- **Attack scenario:** Not attacker-driven; this is self-inflicted. A monitor
  polling `/health` or `/ready` gets blocked and pages stop.
- **Impact:** Loss of availability signal exactly when it is needed.
- **Fix:** `/health`, `/healthz`, `/ready`, `/readyz` (with or without the
  `/api/v1` prefix) no longer count as bot detections.
- **Status:** Fixed.
- **Verification:** Code inspection plus the existing suite (health probes still
  return 200 under blocked/unblocked scenarios).

### F-06 — Admin post-login redirect accepted a protocol-relative path (Low)

- **Where:** `admin/src/pages/LoginPage.jsx:40-50`.
- **Before:** `from.startsWith('/') && !from.startsWith('//')` accepted
  `/\evil.example`, which browsers normalise to `//evil.example`.
- **Why it matters:** Defence in depth. The value comes from router state that
  this app writes, not from a URL parameter, so exploitability was low.
- **Fix:** Also reject backslashes and control characters before navigating.
- **Status:** Fixed.
- **Verification:** Admin build passes; the guard is a pure string check on the
  navigation target.

### F-07 — CORS rejection disclosed configuration (Low)

- **Where:** `backend/src/config/cors.js:22-30`.
- **Before:** A rejected origin received "Add it to CLIENT_URL or ADMIN_URL in
  .env", which names internal configuration.
- **Fix:** Generic `Origin is not allowed`. The 403 behaviour is unchanged.
- **Status:** Fixed.
- **Verification:** The existing test `disallowed origin is refused` still gets
  403.

### F-08 — No MFA for administrators (Low, open)

Password-only admin login. The Security Center already reports `mfa: false`.
Recommended next step: TOTP or WebAuthn for `owner` and `admin`, with recovery
codes stored hashed. Not implemented here because it needs schema, enrolment UI
and recovery flow, and the request was an audit, not a feature build.

### F-09 — In-memory rate limiting (Low, open)

`express-rate-limit` and the penalty store keep counters in process memory
(`backend/src/security/rateStore.js`). Limits reset on restart and are per
instance. If the API is scaled to more than one process, move the store to Redis
and keep the same keys. Documented, not changed.

### F-10 — Unsubscribe accepts a plain email (Low, open)

`POST /api/v1/newsletter/unsubscribe` accepts an email without a token
(`newsletter.service.js`). Anyone who knows an address can unsubscribe it. This
is a deliberate convenience/legal-compliance trade-off. If abuse appears, accept
tokens only and keep the email form for logged-in administrators.

### F-11 — Cloudinary credentials without an upload endpoint (Info)

`env.cloudinary` is read but no upload route exists. Either use it when uploads
are added (with type, size and MIME checks, random filenames, private storage) or
remove the variables to reduce secret surface.

---

## 5. Admin dashboard security findings

### 5.1 Authentication

| Check | Result |
|-------|--------|
| Password hashing | bcrypt, cost 12 (`auth.service.js`) |
| Password strength | minimum 10 chars, letter + number, max 128 |
| Account enumeration | unknown email runs a dummy bcrypt compare; identical generic `401 Invalid email or password` |
| Lockout | 5 failures (configurable) lock the account for 15 min; per-IP limiter 10 failed logins / 15 min |
| Progressive delay | 250 ms × previous failures, capped at 2 s |
| JWT | HS256, `issuer`/`audience` pinned, `jti` matched to a live session row, `tokenVersion` checked |
| Cookie | `HttpOnly`, `Secure` on HTTPS, `SameSite=None` in production (needed for the separate Vercel origin), `path=/`, lifetime equal to session hours |
| Logout | revokes only the presented session, clears the cookie |
| Session expiry | absolute (8 h default) and idle (120 min default), both configurable |
| Password change | revokes every session, bumps `tokenVersion` |
| Password reset | no public reset flow exists; no reset-abuse surface |
| Default credentials | none in code. Seed admin comes from `ADMIN_EMAIL`/`ADMIN_PASSWORD`, and production rejects placeholder values |

Live check: `POST /api/v1/auth/login` with a wrong password returned a generic
`401`, `Cache-Control: no-store`, and rate-limit headers.

### 5.2 Route and API protection

- `adminRouter` applies `requireAuth`, `noStore`, `rejectCrossSiteReads`,
  `adminWriteLimiter` and `auditAdminActions` before any module router.
- Every admin module declares `*.view` for reads and `*.manage` for writes.
- Owner-only surfaces: audit logs, security settings, analytics export, analytics
  data deletion, settings update, user management.
- Frontend route guards (`RequireAuth`) are UX only; the API is the enforcement
  point.
- Live check: `GET /api/v1/admin/security/overview` and `/auth/me` without a
  cookie return `401`.

### 5.3 Data exposure

- Admin sessions list never contains tokens (tested).
- CSV exports now require `data.export` (F-03).
- Responses never include `passwordHash` (schema uses `select: false`).
- Raw visitor IPs are only in analytics and are hashed for storage retention;
  export is owner-only and audited.
- 404 for unknown IDs, 400 for malformed ObjectIds (tested), so IDOR probing does
  not reveal record existence.

### 5.4 Vercel deployment

- `admin/vercel.json` sets `noindex`, `X-Frame-Options: DENY`, CSP,
  `Referrer-Policy: no-referrer`, HSTS, `no-store` for `index.html`.
- Live check confirmed all of these headers are served.
- `assets/*.js.map` returns `403` on both Vercel projects: no source maps are
  published.
- The admin JS bundle contains the API origin and no secret names
  (`SESSION_SECRET`, `COOKIE_SECRET`, `MONGODB_URI`, `ADMIN_PASSWORD`,
  `passwordHash` all absent).
- **Manual:** enable Vercel **Deployment Protection** for preview deployments, or
  disable preview deployments for the admin project. A public preview URL serves
  the same dashboard shell. This cannot be set from the repository.

### 5.5 Cross-origin

- Allowlist only (`allowedOrigins` from `CLIENT_URL` and `ADMIN_URL`), with
  `credentials: true`; no wildcard.
- Live check: preflight from `https://future-xy-9ya.vercel.app` returned `204`
  with `Access-Control-Allow-Origin` for that exact origin and credentials true;
  preflight from `https://evil.example` returned `403`.
- CSRF: every state-changing request needs an allowlisted `Origin`/`Referer`, and
  `Sec-Fetch-Site: cross-site` is refused unless the request is a CORS request
  from an allowlisted origin. Cookie-bearing writes with no origin are refused.
- Unit/integration tests cover cross-origin write refusal, cross-site read
  refusal, and the allowlisted CORS read/write path.

### 5.6 Admin test scenarios requested

| # | Scenario | Result |
|---|----------|--------|
| 1 | Open dashboard while logged out | Redirects to `/login`; API returns 401 |
| 2 | Direct access to protected pages | Client redirect; data calls 401 |
| 3 | Call admin APIs unauthenticated | 401 for all tested endpoints |
| 4 | Normal user against admin endpoints | No normal-user accounts exist; `support`/`viewer` roles tested |
| 5 | Modify another user's record | No cross-tenant records; session revoke is role-gated |
| 6 | Change role through payload | No role field is accepted by any admin update (allowlists) |
| 7 | Reuse expired/revoked token | Revoked session returns 401 (tested) |
| 8 | Repeated login failures | 429 after threshold (tested) |
| 9 | Secrets in production files | None found in the live admin bundle |
| 10 | Logout prevents further access | Session revoked, `/auth/me` returns 401 (tested) |

---

## 6. Verified as already secure (no change)

- NoSQL injection: bodies are stripped of `$` keys and dots; list filters accept
  plain strings only; `escapeRegex` for search. Test: operator injection in the
  login body is rejected.
- Mass assignment: `pickFields` allowlists on services, products, offers, orders;
  `updateOrder` accepts only `status` and `adminNotes`.
- XSS: React escaping in both apps; no `dangerouslySetInnerHTML`; the API serves
  JSON with `default-src 'none'` CSP. `escapeHtml` is used in email templates.
- CSRF and CORS: allowlist plus `Sec-Fetch-Site` checks.
- Secrets: no committed `.env`; `.env` and `*.log` are git-ignored;
  `scripts/check-secrets.mjs` reports no findings (255 files scanned); git history
  contains no `.env` commit.
- Headers: CSP, HSTS, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`,
  `Permissions-Policy`, COOP, `X-Permitted-Cross-Domain-Policies` on the API; CSP
  and equivalents on both Vercel projects.
- File uploads: none exist, so upload validation is not applicable.
- Email: subject CRLF stripped; addresses validated; SMTP TLS verification on;
  footer injection cannot duplicate.
- Audit log: SHA-256 hash chain; `verifyAuditChain` reports `{checked: 48, ok: true}`
  in the suite.

---

## 7. Manual configuration required on hosting platforms

1. **Redeploy the API** on AletCloud so the dependency and code fixes are live.
   The live API currently serves an older build.
2. **Rebuild and redeploy both Vercel projects** (`client`, `admin`) after the
   `react-router` upgrade.
3. **Backend environment** (`future-xy.app.aletcloud.com`):
   - `CLIENT_URL=https://futurexy.com.et`
   - `ADMIN_URL=https://future-xy-9ya.vercel.app` (must be exact, scheme included)
   - `SITE_URL=https://futurexy.com.et`
   - `TRUST_PROXY=1` (raise only if the host adds more proxy hops)
   - `MONGODB_URI` with `mongodb+srv://` or `tls=true`
   - `SESSION_SECRET`, `COOKIE_SECRET`: 32+ random chars, not the example values
4. **Vercel (admin project):** enable Deployment Protection for preview
   deployments, or turn previews off. Keep the production domain unchanged.
5. **DNS/TLS:** both hosts already serve HTTPS with HSTS. If the domain supports
   it, submit `futurexy.com.et` to the HSTS preload list after checking every
   subdomain is HTTPS-only.
6. **Backups:** schedule `scripts/backup-mongodb.sh` and test a restore.
7. **Optional MFA** for `owner`/`admin` accounts.

---

## 8. Testing results

| Check | Command | Result |
|-------|---------|--------|
| Dependency vulnerabilities | `npm audit --omit=dev` | Before: 4 (2 critical, 1 high, 1 moderate). After: **0** |
| Committed secrets | `node scripts/check-secrets.mjs` | No findings, 255 files |
| Security regression suite | `npm run test:security` | **72/72 checks pass** (68 before this audit + 4 new export tests) |
| Client production build | `SITE_URL=https://futurexy.com.et npm run build -w client` | Success |
| Admin production build | `npm run build -w admin` | Success |
| Live unauth admin API | `GET /api/v1/admin/security/overview` | 401 |
| Live CORS allowlist | `OPTIONS /auth/login` with admin origin | 204, exact origin, credentials true |
| Live CORS rejection | `OPTIONS /auth/login` with `evil.example` | 403 |
| Live headers | website, admin, API | CSP, HSTS, `nosniff`, DENY, Referrer-Policy, Permissions-Policy present |
| Live source maps | `*.js.map` on both Vercel projects | 403 |
| Live admin bundle secret scan | pattern search | No secret names found |
| Login failure behaviour | wrong password | 401, generic message, `no-store` |

Limitations: no authenticated production testing (no credentials used), no
destructive tests, no ZAP baseline (no authorised staging target), no Vercel
dashboard access, and no database-level review. The in-memory test suite uses the
development environment with real app code and the real database models, but
with test secrets and a throwaway database.

---

## 9. Files changed in this audit

| File | Change |
|------|--------|
| `backend/package.json`, `package-lock.json` | `mongoose` → `^9.13.3` |
| `client/package.json`, `admin/package.json`, `package-lock.json` | `react-router-dom` → `^7.18.7` |
| `backend/src/middleware/security.js` | Fail-safe settings read in `requestFirewall`; health/readiness probes excluded from bot detection |
| `backend/src/routes/index.js` | Contact CSV export requires `data.export` |
| `backend/src/modules/newsletter/newsletter.admin.routes.js` | Subscriber CSV export requires `data.export` |
| `backend/src/config/cors.js` | Generic origin-rejection message |
| `admin/src/pages/LoginPage.jsx` | Strict same-origin post-login redirect guard |
| `backend/tests/security.test.mjs` | Four regression checks for bulk-export authorisation |

---

## 10. Final security status

**Security improvements completed, further review required.**

- No known critical or high vulnerability remains in the tested scope; the two
  dependency CVEs were the only critical/high items and are fixed and verified by
  `npm audit` and the passing suite.
- Open items are documented above: MFA, in-memory rate limits, unsubscribe by
  email, Vercel preview protection, and the redeploy steps.
- This report makes no claim that the site is completely secure. New code can
  introduce new weaknesses; rerun `npm run test:security` and
  `npm audit --omit=dev` after every change.
