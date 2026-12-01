# FUTURE XY — Security Architecture & Audit

This document records the audit that was performed, what was changed, what still
needs manual configuration, and what is deliberately **not** implemented.

Status labels used below:

- **FIXED AND TESTED** — implemented and covered by the automated suite.
- **IMPLEMENTED, NOT YET TESTED** — code is in place but has no automated proof.
- **MANUAL CONFIGURATION REQUIRED** — needs dashboard/infrastructure work.
- **NOT IMPLEMENTED** — intentionally out of scope (with the reason).
- **NOT APPLICABLE** — the feature does not exist in this project.

---

## 1. Audit findings

The whole repository was reviewed: backend (Express/Mongoose), client and admin
React apps, shared package, environment handling, cookies, deployment configs
and dependencies.

| # | Severity | Finding | Status |
|---|----------|---------|--------|
| 1 | **Critical** | Production could boot with the documented placeholder `SESSION_SECRET` / `COOKIE_SECRET`. The old length check (≥ 24 chars) passed because the placeholder is 32 chars, so anyone with the repository could forge admin JWTs (full authentication bypass). | FIXED AND TESTED |
| 2 | **Critical** | No IP-level containment: a blocked or abusive source could keep hitting login, tracking and admin endpoints until a per-process limiter tripped. A restart cleared everything. | FIXED AND TESTED |
| 3 | **High** | Sessions were stateless JWTs with no server-side record. A stolen cookie could not be revoked for eight hours, there was no session list, and logout invalidated *every* device instead of one. | FIXED AND TESTED |
| 4 | **High** | No detection or monitoring: endpoint scanning, injection probes, permission denials and failed logins were invisible. Nothing escalated, nothing alerted. | FIXED AND TESTED |
| 5 | **High** | Authorisation was role-blind: `owner` and `editor` both had full read access to orders, messages, analytics and raw visitor IPs. No permission checks existed outside `requireOwner`. | FIXED AND TESTED |
| 6 | **High** | Login had a fixed lockout but no per-IP failure budget, no progressive delay, and failures were only written to the audit log — never surfaced or escalated. | FIXED AND TESTED |
| 7 | **Medium** | No request timeouts, URL length cap, method allowlist or content-type enforcement, so slow-loris style requests and malformed traffic reached the application. | FIXED AND TESTED |
| 8 | **Medium** | Audit log was append-only but not tamper-evident: a record could be edited in the database without trace. | FIXED AND TESTED |
| 9 | **Medium** | Admin `GET` endpoints (including the raw-IP CSV export) could be triggered from another site while the `SameSite=None` cookie was attached. | FIXED AND TESTED |
| 10 | **Medium** | Security headers were good on the API but not validated against the admin frontend's needs; no `Cross-Origin-Opener-Policy`/`X-Permitted-Cross-Domain-Policies`. | FIXED AND TESTED |
| 11 | **Medium** | No MFA for administrator accounts. | NOT IMPLEMENTED |
| 12 | **Medium** | Rate limiting is in-process memory: it does not survive restarts and is per-instance. | MANUAL CONFIGURATION REQUIRED |
| 13 | **Low** | Health endpoint reports uptime and database state to anyone. | ACCEPTED (documented) |
| 14 | **Low** | Production database connection is not checked for TLS; a plaintext `mongodb://` URI only warns. | MANUAL CONFIGURATION REQUIRED |
| 15 | **Low** | No backup or restore procedure existed. | MANUAL CONFIGURATION REQUIRED |
| 16 | **Info** | Cloudinary upload credentials are read from env but no upload endpoint exists. | NOT APPLICABLE |

### Verified as already solid

- Parameterised Mongoose queries, `buildListQuery` accepting only plain strings,
  and body sanitisation that strips `$`-prefixed and dotted keys (NoSQL injection).
- `pickFields` allowlists for mass-assignment protection.
- CSRF via Origin/Referer allowlist with `SameSite` cookies.
- CORS allowlist, no wildcard with credentials.
- bcrypt (cost 12) hashing, timing-equalised login for unknown accounts.
- Helmet CSP for the JSON API, `no-store` on admin/auth responses.
- React output escaping; no `dangerouslySetInnerHTML` in either app.
- `.env` and logs are git-ignored; no secrets in client bundles (only `VITE_API_URL`).

---

## 2. Defence layers (in request order)

1. **`ipGuard`** — blocked addresses are refused with a generic `403 Forbidden`
   before body parsing, validation or any database read. Rule details are never
   returned. `req.ip` is derived from the socket plus the configured trusted
   proxy hop count, so `X-Forwarded-For` cannot be used to evade a block.
2. **`requestFirewall`** — method allowlist, URL length cap, content-type
   enforcement for write requests, 256 kB header/body ceiling, per-request
   timeout, method-override rejection, and progressive response delays for
   addresses that are already misbehaving.
3. **CORS + CSRF** — origin allowlist; writes also require a `Sec-Fetch-Site`
   that is not `cross-site`; cookie-bearing writes without an Origin are refused.
4. **`securityMonitor`** — sensitive-path probes, injection signatures, scanner
   and automation user agents. Findings are recorded and escalate through the
   detection engine; a single hit never blocks anyone.
5. **Permissions** — every admin route declares `resource.action`; the backend is
   the only source of truth.
6. **Session registry** — JWT `jti` must match a live, unrevoked, unexpired,
   non-idle `AdminSession` row.
7. **Detection & response** — counters, thresholds, temporary blocks and
   escalation to admin review.
8. **Audit chain** — SHA-256 hash chain over every admin mutation and security
   action, verifiable from the dashboard.

---

## 3. IP blocking system

- **Model** `IPRule`: `block` or `trust`, single address or CIDR (IPv4/IPv6),
  reason, notes, source (`manual`/`auto`), creator, expiry, status, hit counter,
  approximate country, linked security event.
- **Durations**: 15 min, 1 h, 6 h, 24 h, 7 d, 30 d, permanent.
- **Self-lockout guard**: an administrator cannot block their own current
  address unless the request explicitly confirms it.
- **Range guard**: blocks wider than `/8` (IPv4) or `/16` (IPv6) are refused;
  `/0` is impossible.
- **Trusted list**: manually trusted addresses and configured trusted CIDRs are
  never blocked, and are exempt from automatic blocking.
- **Expiry**: a maintenance job runs at boot and every five minutes, marking
  lapsed blocks `expired` (history is kept, matching stops immediately).
- **Loopback and RFC1918 addresses are never auto-blocked**, which protects NAT,
  shared offices and uptime monitors.

## 4. Automatic threat detection

| Detection | Event type | Default escalation |
|---|---|---|
| Rate limit exceeded | `rate_limit.exceeded` | counts toward auto-block |
| Failed sign-ins | `auth.login.failed` | lockout + counter |
| Unauthorized/permission denied | `access.unauthorized`, `access.forbidden` | counter |
| Unknown endpoint scanning | `scan.path` | counter |
| Injection signatures | `injection.pattern` | counter (high) |
| Malformed requests / bad JSON | `request.malformed` | counter |
| Scanner / automation user agents | `bot.detected` | counter |

Response levels:

1. **Monitor** — event stored, nothing else.
2. **Throttle** — per-address penalty adds 150–1500 ms to responses.
3. **Block** — temporary automatic block (`autoBlockMinutes`, default 60).
4. **Review** — when one address is auto-blocked
   `autoBlockEscalationCount` times in 24 h, a critical event requiring
   administrator acknowledgement is created instead of a longer ban.

Automatic blocks are **never permanent**, and every threshold is configurable in
**Security → Settings**.

## 5. Administrator protection

- bcrypt cost 12; 10-character minimum with letter + number; password reuse
  rejected.
- Per-IP sign-in limiter, per-account lockout (configurable), progressive delay,
  generic error messages, timing equalisation for unknown accounts.
- Every sign-in is recorded; a sign-in from an address this account has not used
  recently raises `auth.login.new_ip`.
- Sessions: server-side registry, absolute lifetime (default 8 h), idle timeout
  (default 120 min), per-device revocation, "sign out other devices", and full
  revocation on password change. Tokens stay in the HttpOnly cookie and are never
  rendered in the dashboard.
- **MFA is not implemented.** Add TOTP (e.g. `otplib`) before exposing the
  dashboard to the public internet if your risk model requires it.

## 6. Permissions

Roles: `owner` (super admin), `admin`, `editor`, `support`, `viewer`.
The map lives in `backend/src/security/permissions.js`.

| Capability | owner | admin | editor | support | viewer |
|---|---|---|---|---|---|
| Dashboard | ✓ | ✓ | ✓ | ✓ | ✓ |
| Analytics view | ✓ | ✓ | ✓ | ✓ | ✓ |
| Analytics export / delete | ✓ | ✓ | – | – | – |
| Services / products | ✓ | ✓ | ✓ | – | view |
| Offers | ✓ | ✓ | ✓ | – | – |
| Orders | ✓ | ✓ | view | ✓ | view |
| Messages | ✓ | ✓ | – | ✓ | view |
| Site settings | ✓ | ✓ | view | – | – |
| Security view | ✓ | – | – | – | – |
| Security manage / IP blocks | ✓ | – | – | – | – |
| Users | ✓ | – | – | – | – |

There is **no user-management endpoint** (accounts are created by the seed
process), so privilege escalation through the API is not possible. When adding
user management later, enforce "an actor may never raise their own role" in the
service layer and audit every change.

## 7. API hardening

- Strict body limits (200 kB), URL length limit, request timeout.
- `sanitizeInput` strips operator keys from bodies; list filters accept strings
  only; sort fields are allowlisted; pagination is capped at 48 rows.
- Error handler maps validation/cast/duplicate errors and never returns stack
  traces or database errors in production.
- `no-store` on everything authenticated.
- Content-type enforcement: JSON only for API writes.

## 8. Database

- All queries are parameterised; no user-supplied objects reach a query.
- Connection string stays server-side; `.env` is ignored by git.
- `npm run seed` creates only the first admin and never overwrites content.
- Indexes and TTLs: audit 180 days, security events 365 days, analytics TTLs,
  session purge 30 days after expiry.
- **Manual**: enable Atlas database authentication, a least-privilege user
  (`readWrite` on one database only), IP access list restricted to the API host,
  and TLS (`mongodb+srv://`). Production logs a warning for plaintext URIs.

## 9. Uploads, SSRF, path traversal

There are **no upload endpoints** in this project (Cloudinary credentials exist
but are unused), so upload validation is **NOT APPLICABLE**. If uploads are added:
allowlist MIME + magic bytes, randomise filenames, cap size and dimensions,
reject SVG unless sanitised, and never serve uploads from the API origin.

Outbound HTTP requests: the backend only sends email through the configured SMTP
transport; no user-supplied URL is ever fetched, so SSRF is **NOT APPLICABLE**
today. Any future URL fetcher must block loopback, RFC1918 and link-local ranges.

## 10. Backups

`scripts/backup-mongodb.sh` performs an encrypted-at-rest-by-your-provider
`mongodump` to a dated archive and prunes old copies. A restore has **not** been
tested against a real Atlas cluster (no credentials in this environment) —
schedule one before launch and record the result.

## 11. Manual deployment requirements

1. Generate real secrets: `openssl rand -hex 48` for `SESSION_SECRET` and
   `COOKIE_SECRET`. Production refuses placeholders and anything under 32 chars.
2. Set `ADMIN_PASSWORD` to a unique value ≥ 12 chars (placeholders are rejected).
3. `TRUST_PROXY` must match the real hop count (Vercel/Cloudflare → 1; direct → 0).
   A wrong value lets clients spoof their address and bypass IP rules.
4. Put the API behind Cloudflare (or an equivalent WAF/CDN):
   - Proxy the API hostname (orange cloud), enable "Under Attack" for floods.
   - Turn on managed rules + OWASP core ruleset, bot fight mode, and a rate-limit
     rule on `/api/v1/auth/login` and `/api/v1/analytics/track`.
   - Restrict origin access to Cloudflare IPs so the API cannot be hit directly.
   - Keep geo headers enabled (the dashboard shows `Unknown` without them).
5. Enable Atlas authentication + TLS + IP allowlist as described above.
6. Run `npm run seed` once, sign in, change the password, then create any
   additional accounts through a controlled process.
7. Schedule `scripts/backup-mongodb.sh` (cron/GitHub Action) with off-server
   storage, and perform a restore drill.
8. If you terminate TLS at a proxy, confirm HSTS is served on the public origin
   (the API sets it in production; the frontends set it in `vercel.json`).

**Application-level rate limiting cannot stop a volumetric DDoS.** Only edge
mitigation (Cloudflare/AWS Shield) can absorb traffic that exceeds the server's
capacity.

## 12. Testing

`backend/tests/security.test.mjs` boots the real app on an in-memory MongoDB and
runs 66 checks covering authentication, RBAC, blocking, CIDR, IPv6, expiry, trust
overrides, auto-detection, injection recording, rate limits, lockout, CSRF/CORS,
firewall, sessions, settings validation, audit-chain verification and IDOR.

Run it with:

```bash
npm run test:security
```

It never touches a real database: the connection string is replaced with a
temporary in-memory instance before the app is imported.

DAST (OWASP ZAP) and ASVS verification were **not** performed in this
environment; the suite above is the automated baseline.
