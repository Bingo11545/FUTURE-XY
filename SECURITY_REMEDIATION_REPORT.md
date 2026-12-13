# FUTURE XY — Backend Environment Security Remediation Report

Date: 2026-12-09
Scope: backend configuration and startup validation (`backend/src/config/`), database connection, CORS origin handling, tests and environment documentation.
Constraint kept: no business logic, UI or deployment was changed. No production credential was rotated.

---

## 1. Original weaknesses

| # | Area | Weakness | Risk |
|---|------|----------|------|
| 1 | URL validation | `validateUrlList()` accepted `http://` in production and accepted values with paths, queries or embedded credentials | A production origin could be downgraded to plaintext; a malformed value could silently break cookies, CSRF or email links |
| 2 | MongoDB TLS | TLS was inferred from the URI prefix; only a `console.warn` for `mongodb://`, and startup continued | Production could run on an unencrypted database connection |
| 3 | TRUST_PROXY | Defaulted to `1` for every deployment, with no production requirement | Wrong hop count means either spoofable client IPs or every client sharing one IP; both break IP-based blocking |
| 4 | Config object | One `env` object held secrets and public values; nothing prevented accidental serialisation | A future log line or endpoint returning `env` would leak secrets |
| 5 | Secrets | Length and placeholder checks only; reuse of the same value for session and cookie secrets was allowed; low-variety strings passed | One leaked secret could compromise signing and cookie parsing |
| 6 | Boolean/integer parsing | `bool()` treated any value except an explicit false-list as `true`; `boundedInt()` used `parseInt`, so `25abc` became `25` | Typos in production silently became the opposite setting or a truncated number |
| 7 | `BACKEND_PUBLIC_URL` | Stored as a raw trimmed string | Invalid or `http://` values could reach generated links |
| 8 | CORS | Loopback expansion existed; no production guard against local origins, wildcards or credentialed misuse | A development origin could enter a production allowlist |
| 9 | dotenv | `backend/.env` was loaded with `override: true` in every environment | A stray file on a server could silently replace deployed secrets |
| 10 | Public API surface | `backendPublicUrl` was unused; no explicit public/private split | Configuration surface was larger than needed and untested |

---

## 2. Files changed

| File | Change |
|------|--------|
| `backend/src/config/env.js` | Rewritten validation: HTTPS rules, Mongo TLS rules, strict trust proxy, strict booleans/integers, secret reuse and entropy checks, public/private split, production dotenv guard, origin hardening |
| `backend/src/config/database.js` | Pins TLS in `mongoose.connect` and verifies the connected client's resolved TLS option; refuses to continue when encryption is not active |
| `backend/tests/env.test.mjs` | New 42-check environment suite (child process per case) |
| `backend/package.json` | New `test:env` script |
| `.env.example` | Documents HTTPS, TLS, strict types, secret generation and the required `TRUST_PROXY` |
| `SECURITY_REMEDIATION_REPORT.md` | This report |

Nothing was removed. Every existing environment variable name is still read, and every existing `env` field is still exported, so no import breaks.

---

## 3. Exact fixes

### 3.1 Production HTTPS validation (`validateUrlList`)

- `CLIENT_URL` (or `FRONTEND_URL`), `ADMIN_URL`, `SITE_URL` and `BACKEND_PUBLIC_URL` must use `http://` or `https://`; other protocols throw.
- In production (`NODE_ENV=production`) only `https://` is accepted. The error names the insecure value.
- Origin values (`CLIENT_URL`, `ADMIN_URL`, `SITE_URL`, `BACKEND_PUBLIC_URL`) must be bare origins. A path, query or fragment throws.
- Embedded credentials (`https://user:pass@host`) throw.
- A wildcard (`*`) throws.
- Multiple origins stay supported: comma-separated lists are validated item by item and normalized to `scheme://host:port`.
- HTTP stays valid in `development` and `test`, so local Vite ports keep working.

### 3.2 MongoDB TLS enforcement

`validateMongoUri()` now:

- Requires `mongodb://` or `mongodb+srv://`.
- Rejects `tlsInsecure=true`, `tlsAllowInvalidCertificates=true`, `tlsAllowInvalidHostnames=true` and `sslValidate=false` in every environment.
- In production requires `mongodb+srv://` **or** `mongodb://` with `tls=true` / `ssl=true`. `tls=false` on SRV is rejected.
- Reads URI parameters through `URL` with a regex fallback, so a URI that `URL` cannot parse is still checked.

`database.js` now:

- Adds `tls: true`, `tlsAllowInvalidCertificates: false`, `tlsAllowInvalidHostnames: false` to the connection options in production.
- After connecting, reads the value the driver resolved (see `backend/src/config/mongoTls.js`) and refuses to continue only when the driver explicitly reports `tls: false`. This does not trust the URI text alone.
- The check is deliberately one-sided: an unreadable options object cannot stop the API from booting, because the client was already created with `tls: true` and a TLS-only URI was validated first. A new driver version that hides the field produces a warning, not a failed start.
- Options are read from `client.options`, `client.s.options` and the topology options, and both `tls` and `ssl` are accepted, so a correct `mongodb+srv://` connection is never rejected.
- Certificate verification is never disabled.

### 3.3 TRUST_PROXY

- Development and test: default `0` (no proxy assumed). Vite proxies in this project do not add a hop, so client IPs come from the socket.
- Production: `TRUST_PROXY` is **required**. Missing or empty stops startup with an explanation.
- Accepted values:
  - integer hop count `0`–`10` (e.g. `1` for one managed proxy);
  - comma-separated CIDR list of trusted proxy addresses (validated with the existing IP parser, e.g. `10.0.0.0/8,172.16.0.0/12`).
- Refused: `true`, `*`, `0.0.0.0/0`, `::/0`, and malformed entries.
- `req.ip` is still derived by Express from the socket plus the trusted hops, so `X-Forwarded-For` cannot be used to choose an address.

Live verification performed (read-only, four requests to `https://future-xy.app.aletcloud.com/api/v1/health` with different `X-Forwarded-For` values):

```
no-xff      RateLimit: limit=400, remaining=399
xff=1.1.1.1 RateLimit: limit=400, remaining=398
xff=1.1.1.1 RateLimit: limit=400, remaining=397
xff=2.2.2.2 RateLimit: limit=400, remaining=396
```

All four requests consumed one counter, so a spoofed header did not create a new identity. The current deployment does not let a client choose its IP. The value must still be stated explicitly so a redeploy cannot change it by accident.

**Required production setting:** `TRUST_PROXY=1` for AletCloud if the API sits behind exactly one proxy. Verify after deploy (see section 7).

### 3.4 Public and private configuration

- `env` keeps all existing fields, so no import changes.
- New `publicEnv` export contains only `nodeEnv`, `isProduction`, `siteUrl`, `clientUrl`, `adminUrl`, `backendPublicUrl`, `sessionCookieName`. It is frozen.
- `env.toJSON()` now returns `publicEnv`. If any module serialises the config, secrets are not emitted.
- Private values are not used by either frontend; neither app reads backend env (checked by build scan).
- `backendPublicUrl` is validated instead of copied as raw text.

### 3.5 Secret validation

- Minimum 32 characters (unchanged).
- Documented placeholders rejected (unchanged list).
- New: at least 10 distinct characters, so `aaaa...` and similar strings fail.
- New: `SESSION_SECRET` and `COOKIE_SECRET` must differ.
- `JWT_SECRET` is still accepted as a fallback for `SESSION_SECRET` for backward compatibility.
- Nothing is auto-generated or replaced. The command is documented instead:
  ```
  node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
  ```

### 3.6 Strict booleans and integers

- `bool()` accepts only `true, false, 1, 0, yes, no, on, off` (case-insensitive). Any other value throws with the variable name.
- `boundedInt()` requires `/^-?\d+$/`, so `25abc`, `1.5` and `1e3` throw. Range limits are enforced with a clear message.
- An unset or empty variable still uses its documented default. An invalid value never becomes a default.
- This changed the call sites for `ANALYTICS_*`, `NEWSLETTER_*`, `SMTP_SECURE` and every numeric limit, all with variable names in the error.

### 3.7 BACKEND_PUBLIC_URL

- Empty stays allowed (nothing in the app reads it today, so an empty value cannot break a feature).
- If set: valid `http(s)` URL, bare origin, no credentials, and `https://` in production.

### 3.8 CORS

- `allowedOrigins` comes only from `CLIENT_URL` and `ADMIN_URL`. No wildcard is possible; the validator throws on `*`.
- Production rejects `localhost`, `127.0.0.1`, `::1`, `0.0.0.0`, `*.localhost`, `*.local` and private IP ranges.
- Loopback expansion (`127.0.0.1` ↔ `localhost`) happens only outside production.
- `credentials: true` stays, and is only safe because the list is explicit and never a wildcard.
- Authentication and authorisation are independent of CORS: the middleware and permission checks run on the server regardless of the `Origin` header.

### 3.9 Related checks (reviewed, not changed)

- **Cookie:** `HttpOnly`, `Secure` when HTTPS, `SameSite=None` in production for the separate admin origin, `path=/`, lifetime equal to the session. Correct for this topology.
- **JWT:** HS256 pinned on sign and verify, `issuer`/`audience` pinned, `jti` bound to a live session row, `tokenVersion` checked after a password change. No change needed.
- **Auth middleware:** reads the cookie only, never an `Authorization` header or query parameter. No change needed.
- **Login rate limiting:** per IP (10 failures / 15 min) plus per-account lockout and progressive delay. No change needed.
- **Error handling:** production returns `Something went wrong`; stack traces are not sent. No change needed.
- **Security headers:** helmet on the API, `vercel.json` headers on both sites. No change needed.
- **dotenv:** `backend/.env` is ignored in production, so hosting variables are authoritative.

---

## 4. Tests performed

All tests were run locally against the real modules. No production data was touched.

### 4.1 Environment suite — `npm run test:env -w backend`

42 of 42 checks pass. Each case starts a fresh Node process, so startup validation is tested exactly as deployed.

Covered:

| Requirement | Cases |
|-------------|-------|
| Valid production config | starts; allowlist is exactly the two configured origins; no loopback origin |
| Valid development config | starts; `TRUST_PROXY` defaults to `0`; loopback expansion works; HTTP backend URL accepted |
| Private values | serialised `env` has no `sessionSecret`, `cookieSecret` or `mongoUri`; `publicEnv` has only public keys |
| Production HTTPS | HTTP website, admin, site and backend URLs all rejected |
| URL structure | malformed value, `ftp://`, path in an origin, `*`, embedded credentials all rejected |
| Local origins in production | `https://localhost` and `https://192.168.1.10` rejected |
| Mongo TLS | plain `mongodb://` rejected; `mongodb://...?tls=true` accepted; SRV with `tls=false` rejected; `tlsInsecure`, `tlsAllowInvalidHostnames` rejected; missing URI rejected |
| Mongo TLS connect check | `mongodb+srv://` resolves `tls: true` with and without the production options; `tls=true` and `ssl=true` resolve `tls: true`; explicit `tls=false` throws and disconnects; unreadable options warn instead of throwing; a real TLS connection through a TLS proxy to a real mongod passes the check (`npm run test:db-tls -w backend`, 8/8) |
| TRUST_PROXY | missing in production rejected; `true` rejected; `0.0.0.0/0` rejected; invalid CIDR rejected; CIDR list accepted |
| Secrets | placeholder, short, low-variety, equal session/cookie, missing cookie all rejected |
| Strict types | `always`/`maybe` boolean rejected; documented spellings accepted; `25abc` rejected; out-of-range and fractional integers rejected; invalid port rejected |

### 4.2 Security suite — `npm run test:security`

72 of 72 checks pass (unchanged from the previous audit). This includes:

- admin login, session cookie flags, `/auth/me`;
- RBAC for owner, admin, editor, support and viewer;
- unauthenticated admin requests return 401;
- IDOR and malformed IDs;
- CSRF and CORS allow/deny paths;
- blocks, CIDR and IPv6 handling, auto-block escalation;
- rate limits and account lockout;
- audit hash chain verification;
- the four bulk-export authorisation checks added in the previous audit.

**Admin login and API behaviour still work** in that suite: owner and role logins succeed, `/auth/me` returns permissions, and all protected reads/writes behave as before.

### 4.3 Frontend builds and secret scan

- `SITE_URL=https://futurexy.com.et npm run build -w client` → success.
- `npm run build -w admin` → success.
- Scan of `client/dist` and `admin/dist` for `SESSION_SECRET`, `COOKIE_SECRET`, `MONGODB_URI`, `SMTP_PASS`, `ADMIN_PASSWORD`, `CLOUDINARY_API_SECRET` → no matches.

### 4.4 Tests not performed

- No authenticated test against production (no production credentials used).
- No destructive test against the production database.
- MongoDB TLS was tested against a local mongod behind a TLS proxy with a generated CA, not against a live Atlas cluster.
- The real Atlas `mongodb+srv://` DNS lookup and handshake were not performed from this machine.
- Vercel and AletCloud dashboards were not accessed.

---

## 5. Remaining vulnerabilities

| # | Severity | Item | Why it remains |
|---|----------|------|----------------|
| 1 | Medium | No MFA for administrators | Needs schema, enrolment UI and recovery flow; out of scope for a config fix |
| 2 | Low | Rate limits and penalty counters are in process memory | Correct for one instance; needs Redis when the API is scaled |
| 3 | Low | `TRUST_PROXY` correctness depends on the host topology | Cannot be proven from the repository; a wrong value makes IP limiting either global or spoofable |
| 4 | Low | Newsletter unsubscribe accepts a plain email | Deliberate convenience/legal trade-off |
| 5 | Low | MongoDB TLS verified at connect time only | A later reconnect is handled by the driver with the same pinned options; the startup check is covered by `tests/database-tls.test.mjs` |
| 6 | Info | Cloudinary credentials exist with no upload endpoint | Keep or remove when uploads are added |

---

## 6. Required environment variable changes

Set these on the API host (`future-xy.app.aletcloud.com`) before the next deploy. The new validation stops the process if they are wrong.

| Variable | Required value |
|----------|----------------|
| `NODE_ENV` | `production` |
| `TRUST_PROXY` | `1` for one AletCloud proxy. **New requirement** — startup fails without it |
| `CLIENT_URL` | `https://futurexy.com.et` |
| `ADMIN_URL` | `https://future-xy-9ya.vercel.app` |
| `SITE_URL` | `https://futurexy.com.et` |
| `BACKEND_PUBLIC_URL` | Optional. If set, `https://future-xy.app.aletcloud.com` |
| `MONGODB_URI` | `mongodb+srv://...` or `mongodb://...?tls=true` |
| `SESSION_SECRET` | 32+ characters, at least 10 distinct, not a placeholder |
| `COOKIE_SECRET` | Different from `SESSION_SECRET`, same strength |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Only needed to seed an empty database; password 12+ characters |

Generate new values only if you want to rotate:

```
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Run it twice and use one value for each secret.

---

## 7. Manual hosting instructions

### AletCloud (API)

1. Add `TRUST_PROXY=1` and confirm the HTTPS URLs above.
2. Redeploy. Watch the startup log: `[api] env presence: ... TRUST_PROXY=1`.
3. Verify the hop count. This request must show a **single** shared counter, not a new one per header value:
   ```
   for ip in "" 1.1.1.1 2.2.2.2; do
     curl -sS -o /dev/null -D - https://future-xy.app.aletcloud.com/api/v1/health \
       ${ip:+-H "X-Forwarded-For: $ip"} | grep -i '^RateLimit:'
   done
   ```
   - If the counter decreases across all calls: the value is correct.
   - If every call reports the same full limit: the hop count is too high.
   - If a spoofed header resets the counter: the hop count is too low.
4. Confirm the database URI uses `mongodb+srv://` or `tls=true`. Startup now fails otherwise.

### Vercel (both frontends)

No change is needed to the security headers; they are already in `vercel.json`. Rebuild both projects so the dependency and client changes from the previous audit go live. Keep `VITE_API_URL` / `VITE_API_BASE_URL` on the client project pointing at the API origin. Do not put backend secrets in Vercel variables.

### Local development

- `CLIENT_URL=http://localhost:5173`, `ADMIN_URL=http://localhost:5174` stay valid.
- `TRUST_PROXY` can stay empty (defaults to `0`).
- `MONGODB_URI` can stay empty (in-memory database).

---

## 8. Secrets to rotate

- No production secret was found in the repository, in git history, or in either frontend bundle. `scripts/check-secrets.mjs` still reports no findings.
- The local `.env` on this workstation contains real SMTP credentials. It is git-ignored and was never committed. Rotate the SMTP password **only** if that file was shared, copied to a server, or included in a support request.
- If `SESSION_SECRET` or `COOKIE_SECRET` is the same value in two environments, generate separate values. Rotating either one signs out every admin session; that is expected and safe.

---

## 9. Result

The backend now fails closed on production misconfiguration:

- no HTTP origins in production;
- no unencrypted database connection, verified after the handshake;
- no implicit proxy trust;
- no secret reuse or low-quality secrets;
- no silent boolean or integer coercion;
- no path for private values into a serialised response or frontend bundle.

All 42 environment checks and all 72 security checks pass, and both frontends build.
This report does not claim the system is invulnerable; the open items in section 5 still apply.
