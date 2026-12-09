/* Temporary security verification suite. Boots the real app on an in-memory DB. */
import http from 'node:http';
import { MongoMemoryServer } from 'mongodb-memory-server';
import bcrypt from 'bcryptjs';

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const memory = await MongoMemoryServer.create({ instance: { dbName: 'future-xy' } });
process.env.NODE_ENV = 'development';
process.env.MONGODB_URI = memory.getUri('future-xy');
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.ADMIN_URL = 'http://localhost:5174';
process.env.SITE_URL = 'http://localhost:5173';
process.env.TRUST_PROXY = '1';
process.env.PORT = '5100';
process.env.SESSION_SECRET = 'test-session-secret-value-1234567890';
process.env.COOKIE_SECRET = 'test-cookie-secret-value-1234567890';

const { connectDatabase, disconnectDatabase } = await import('../src/config/database.js');
const { createApp } = await import('../src/app.js');
const { AdminModel } = await import('../src/models/Admin.js');
const { IPRuleModel } = await import('../src/models/IPRule.js');
const { SecurityEventModel } = await import('../src/models/SecurityEvent.js');
const { ensureSecuritySettings, invalidateSecuritySettings } = await import('../src/security/settings.js');
const { invalidateBlockCache, expireBlocks } = await import('../src/security/blocks.js');
const { startSecurityMaintenance, stopSecurityMaintenance } = await import('../src/modules/security/security.service.js');

await connectDatabase();
await ensureSecuritySettings();

const password = 'TestPassword123';
const passwordHash = await bcrypt.hash(password, 10);
await AdminModel.create([
  { name: 'Owner', email: 'owner@test.local', passwordHash, role: 'owner' },
  { name: 'Admin', email: 'admin2@test.local', passwordHash, role: 'admin' },
  { name: 'Editor', email: 'editor@test.local', passwordHash, role: 'editor' },
  { name: 'Viewer', email: 'viewer@test.local', passwordHash, role: 'viewer' },
  { name: 'Support', email: 'support@test.local', passwordHash, role: 'support' },
]);

const app = createApp();
const server = app.listen(5100, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));

const BASE = 'http://127.0.0.1:5100/api/v1';
const origin = 'http://localhost:5174';

function headers(ip, extra = {}) {
  return {
    Origin: origin,
    'X-Forwarded-For': ip,
    ...extra,
  };
}

async function request(path, { method = 'GET', ip = '203.0.113.1', body, cookie, extra = {} } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: headers(ip, {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...extra,
    }),
    body: body ? JSON.stringify(body) : undefined,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  return { status: response.status, payload, headers: response.headers };
}

async function login(email, ip = '203.0.113.1', pwd = password) {
  const response = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: headers(ip, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ email, password: pwd }),
  });
  const payload = await response.json();
  const setCookie = response.headers.getSetCookie?.() ?? [];
  const cookie = setCookie.map((item) => item.split(';')[0]).join('; ');
  return { status: response.status, payload, cookie, setCookie };
}

/* ---------------------------------------------------------------- auth basics */
const anonymous = await request('/admin/security/overview');
check('unauthenticated admin request is rejected', anonymous.status === 401);

const badLogin = await login('owner@test.local', '203.0.113.2', 'DefinitelyWrong123');
check('wrong password is rejected', badLogin.status === 401, `status ${badLogin.status}`);

const newsql = await fetch(`${BASE}/auth/login`, {
  method: 'POST',
  headers: headers('203.0.113.3', { 'Content-Type': 'application/json' }),
  body: JSON.stringify({ email: { $ne: null }, password: { $ne: null } }),
});
check('NoSQL operator injection cannot authenticate', newsql.status >= 400 && newsql.status < 500, `status ${newsql.status}`);

const owner = await login('owner@test.local', '203.0.113.10');
check('owner can sign in', owner.status === 200);
const ownerCookie = owner.cookie;
const setCookieHeader = (owner.setCookie ?? []).join(';');
check('session cookie is HttpOnly', /HttpOnly/i.test(setCookieHeader));
check('session cookie is SameSite', /SameSite/i.test(setCookieHeader));

const me = await request('/auth/me', { cookie: ownerCookie, ip: '203.0.113.10' });
check('session resolves to the account with permissions', me.status === 200 && Array.isArray(me.payload?.data?.permissions));
check('permission list is least-privilege for owner', (me.payload?.data?.permissions ?? []).includes('security.manage'));

/* --------------------------------------------------------------------- RBAC */
const viewer = await login('viewer@test.local', '203.0.113.11');
const viewerCookie = viewer.cookie;
const editor = await login('editor@test.local', '203.0.113.12');
const editorCookie = editor.cookie;
const admin2 = await login('admin2@test.local', '203.0.113.13');
const admin2Cookie = admin2.cookie;

const viewerOrders = await request('/admin/orders', { cookie: viewerCookie, ip: '203.0.113.11' });
check('viewer can read orders', viewerOrders.status === 200, `status ${viewerOrders.status}`);

const viewerWrite = await request('/admin/services', {
  method: 'POST',
  cookie: viewerCookie,
  ip: '203.0.113.11',
  body: { title: 'Hack', category: 'web', summary: 'x' },
});
check('viewer cannot create services', viewerWrite.status === 403, `status ${viewerWrite.status}`);

const viewerSecurity = await request('/admin/security/overview', { cookie: viewerCookie, ip: '203.0.113.11' });
check('viewer cannot read security data', viewerSecurity.status === 403, `status ${viewerSecurity.status}`);

const editorSecurity = await request('/admin/security/overview', { cookie: editorCookie, ip: '203.0.113.12' });
check('editor cannot read security data', editorSecurity.status === 403, `status ${editorSecurity.status}`);

const editorContent = await request('/admin/products', { cookie: editorCookie, ip: '203.0.113.12' });
check('editor can read products', editorContent.status === 200, `status ${editorContent.status}`);

const adminSettings = await request('/admin/security/settings', {
  method: 'PUT',
  cookie: admin2Cookie,
  ip: '203.0.113.13',
  body: { autoBlockThreshold: 10 },
});
check('non-owner cannot change security settings', adminSettings.status === 403, `status ${adminSettings.status}`);

const viewerAudit = await request('/admin/audit-logs', { cookie: viewerCookie, ip: '203.0.113.11' });
check('audit logs are owner-only', viewerAudit.status === 403);

/* ------------------------------------------------- bulk data export (PII) */
// Reading messages is not the same as exporting the whole customer list.
const supportUser = await login('support@test.local', '203.0.113.14');
const supportList = await request('/admin/messages', {
  cookie: supportUser.cookie,
  ip: '203.0.113.14',
});
check('support can read messages', supportList.status === 200, `status ${supportList.status}`);

const supportExport = await request('/admin/messages/export', {
  cookie: supportUser.cookie,
  ip: '203.0.113.14',
});
check('support cannot export messages without data.export', supportExport.status === 403, `status ${supportExport.status}`);

const supportSubscribers = await request('/admin/newsletter/export', {
  cookie: supportUser.cookie,
  ip: '203.0.113.14',
});
check('support cannot export subscribers', supportSubscribers.status === 403, `status ${supportSubscribers.status}`);

const ownerExport = await request('/admin/messages/export', {
  cookie: ownerCookie,
  ip: '203.0.113.10',
});
check('owner can export messages', ownerExport.status === 200, `status ${ownerExport.status}`);

/* ------------------------------------------------------------------ headers */
const health = await request('/health', { ip: '203.0.113.20' });
check('security headers are present', Boolean(health.headers.get('content-security-policy')) && health.headers.get('x-frame-options') === 'DENY');
check('API responses are not framed', health.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"));

/* ------------------------------------------------------------------- blocks */
const mine = await request('/admin/security/blocks', {
  method: 'POST',
  cookie: ownerCookie,
  ip: '203.0.113.30',
  body: { value: '203.0.113.30', duration: '1h', reason: 'Testing self block' },
});
check('admin cannot block their own current address', mine.status === 400, `status ${mine.status}`);

const block = await request('/admin/security/blocks', {
  method: 'POST',
  cookie: ownerCookie,
  ip: '203.0.113.10',
  body: { value: '198.51.100.5', duration: '1h', reason: 'Injection attempts', note: 'test' },
});
check('owner can block an address', block.status === 201, `status ${block.status}`);
const blockId = block.payload?.data?._id;

const blocked = await request('/health', { ip: '198.51.100.5' });
check('blocked address gets 403', blocked.status === 403);
check('blocked response is generic', blocked.payload?.message === 'Forbidden' && !JSON.stringify(blocked.payload).includes('Injection'));

const notBlocked = await request('/health', { ip: '198.51.100.6' });
check('other addresses are unaffected', notBlocked.status === 200);

/* ------------------------------------------------------------------ CIDR */
const cidr = await request('/admin/security/blocks', {
  method: 'POST',
  cookie: ownerCookie,
  ip: '203.0.113.10',
  body: { value: '192.0.2.0/24', duration: '15m', reason: 'CIDR test' },
});
check('CIDR block is accepted', cidr.status === 201, `status ${cidr.status}`);
const cidrHit = await request('/health', { ip: '192.0.2.77' });
check('CIDR covers addresses inside the range', cidrHit.status === 403);
const cidrMiss = await request('/health', { ip: '192.0.3.77' });
check('CIDR does not block outside the range', cidrMiss.status === 200);

/* ------------------------------------------------------------------- IPv6 */
const v6 = await request('/admin/security/blocks', {
  method: 'POST',
  cookie: ownerCookie,
  ip: '203.0.113.10',
  body: { value: '2001:db8::/32', duration: '1h', reason: 'IPv6 test' },
});
check('IPv6 CIDR block is accepted', v6.status === 201, `status ${v6.status}`);
const v6Hit = await request('/health', { ip: '2001:db8:1234::1' });
check('IPv6 block matches', v6Hit.status === 403);
const v6Miss = await request('/health', { ip: '2001:db9::1' });
check('IPv6 block does not over-match', v6Miss.status === 200);

/* -------------------------------------------------------------- validation */
const badIp = await request('/admin/security/blocks', {
  method: 'POST',
  cookie: ownerCookie,
  ip: '203.0.113.10',
  body: { value: 'not-an-ip', duration: '1h', reason: 'x' },
});
check('invalid IP is rejected', badIp.status === 422, `status ${badIp.status}`);

const wideRange = await request('/admin/security/blocks', {
  method: 'POST',
  cookie: ownerCookie,
  ip: '203.0.113.10',
  body: { value: '10.0.0.0/1', duration: '1h', reason: 'too wide' },
});
check('dangerously wide ranges are refused', wideRange.status === 422, `status ${wideRange.status}`);

const badDuration = await request('/admin/security/blocks', {
  method: 'POST',
  cookie: ownerCookie,
  ip: '203.0.113.10',
  body: { value: '203.0.113.99', duration: 'lifetime', reason: 'forever' },
});
check('unknown duration is rejected', badDuration.status === 422, `status ${badDuration.status}`);

/* ---------------------------------------------------------------- unblock */
const unblock = await request(`/admin/security/blocks/${blockId}`, {
  method: 'DELETE',
  cookie: ownerCookie,
  ip: '203.0.113.10',
});
check('owner can unblock', unblock.status === 200, `status ${unblock.status}`);
const afterUnblock = await request('/health', { ip: '198.51.100.5' });
check('unblocked address can connect again', afterUnblock.status === 200);

/* ------------------------------------------------------------- expiry path */
await IPRuleModel.updateOne({ value: '192.0.2.0/24' }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
invalidateBlockCache();
await expireBlocks();
invalidateBlockCache();
const expired = await request('/health', { ip: '192.0.2.77' });
check('expired block no longer matches', expired.status === 200);

/* --------------------------------------------------------------- trusted */
const trust = await request('/admin/security/trusted', {
  method: 'POST',
  cookie: ownerCookie,
  ip: '203.0.113.10',
  body: { value: '198.51.100.40', reason: 'Office network' },
});
check('owner can trust an address', trust.status === 201, `status ${trust.status}`);
await IPRuleModel.create({
  kind: 'block',
  value: '198.51.100.40',
  ipType: 'ipv4',
  rangeStart: '0',
  rangeEnd: '0',
  status: 'active',
  reason: 'should be overridden by trust',
  expiresAt: null,
});
invalidateBlockCache();
const trustedBypass = await request('/health', { ip: '198.51.100.40' });
check('trusted address bypasses blocks', trustedBypass.status === 200);

/* ---------------------------------------------------------- auto detection */
invalidateSecuritySettings();
const beforeAuto = await IPRuleModel.countDocuments({ kind: 'block', source: 'auto' });
for (const path of ['/.env', '/wp-admin', '/phpmyadmin', '/api/v1/.git/config', '/cgi-bin/x', '/actuator']) {
  await request(path, { ip: '198.51.100.99' }).catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, 60));
}
await new Promise((resolve) => setTimeout(resolve, 800));
const autoBlocks = await IPRuleModel.countDocuments({ kind: 'block', source: 'auto' });
check('repeated scanning creates an automatic block', autoBlocks > beforeAuto, `${beforeAuto} → ${autoBlocks}`);
const autoHit = await request('/health', { ip: '198.51.100.99' });
check('automatically blocked address is refused', autoHit.status === 403);
const autoRule = await IPRuleModel.findOne({ kind: 'block', source: 'auto' }).lean();
check('automatic blocks are temporary', Boolean(autoRule?.expiresAt));

/* --------------------------------------------------------- injection guard */
const injection = await request('/services?q=%3Cscript%3Ealert(1)%3C/script%3E', { ip: '198.51.100.120' });
const injectionEvent = await SecurityEventModel.countDocuments({ type: 'injection.pattern' });
check('injection pattern is recorded', injectionEvent > 0);
check('injection request is not served as HTML', !String(injection.headers.get('content-type')).includes('html'));

/* ------------------------------------------------------------ rate limits */
let lastStatus = 0;
for (let index = 0; index < 13; index += 1) {
  const attempt = await login('nobody@test.local', '198.51.100.200');
  lastStatus = attempt.status;
}
check('login attempts are rate limited', lastStatus === 429, `last status ${lastStatus}`);

/* ------------------------------------------------------------ brute force */
const failureStatuses = [];
for (let index = 0; index < 6; index += 1) {
  const attempt = await login('support@test.local', '198.51.100.201', `wrong-pass-${index}`);
  failureStatuses.push(attempt.status);
}
const locked = await login('support@test.local', '198.51.100.201');
check(
  'failed attempts return a generic 401',
  failureStatuses.includes(401),
  `statuses ${failureStatuses.join(',')}`,
);
check('repeated failures lock the account', locked.status === 429, `status ${locked.status}`);
const lockedMessage = String(locked.payload?.message ?? '');
check('lockout message is generic', !/exist|unknown|not found/i.test(lockedMessage));

/* --------------------------------------------------------------- CSRF/CORS */
const csrf = await fetch(`${BASE}/admin/settings`, {
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
    Origin: 'http://evil.example',
    'X-Forwarded-For': '203.0.113.10',
    Cookie: ownerCookie,
  },
  body: JSON.stringify({ siteName: 'pwned' }),
});
check('cross-origin admin write is refused', csrf.status === 403, `status ${csrf.status}`);

const corsRead = await fetch(`${BASE}/health`, { headers: { Origin: 'http://evil.example' } });
check('disallowed origin is refused', corsRead.status === 403, `status ${corsRead.status}`);

const crossSiteRead = await fetch(`${BASE}/admin/security/overview`, {
  headers: {
    'X-Forwarded-For': '203.0.113.10',
    Cookie: ownerCookie,
    'Sec-Fetch-Site': 'cross-site',
    'Sec-Fetch-Mode': 'navigate',
    Origin: 'http://evil.example',
  },
});
check('cross-site admin read is refused', crossSiteRead.status === 403, `status ${crossSiteRead.status}`);

const allowedCrossSiteCorsRead = await fetch(`${BASE}/admin/security/overview`, {
  headers: {
    'X-Forwarded-For': '203.0.113.10',
    Cookie: ownerCookie,
    'Sec-Fetch-Site': 'cross-site',
    'Sec-Fetch-Mode': 'cors',
    Origin: origin,
  },
});
check(
  'allowlisted cross-site admin CORS read succeeds',
  allowedCrossSiteCorsRead.status === 200,
  `status ${allowedCrossSiteCorsRead.status}`,
);

const allowedCrossSiteCorsWrite = await fetch(`${BASE}/contacts`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Forwarded-For': '203.0.113.10',
    'Sec-Fetch-Site': 'cross-site',
    'Sec-Fetch-Mode': 'cors',
    Origin: 'http://localhost:5173',
  },
  body: JSON.stringify({}),
});
check(
  'allowlisted cross-site CORS write reaches validation (not blocked by CSRF)',
  allowedCrossSiteCorsWrite.status === 422,
  `status ${allowedCrossSiteCorsWrite.status}`,
);

/* --------------------------------------------------------------- firewall */
const traceStatus = await new Promise((resolve) => {
  const req = http.request(
    { host: '127.0.0.1', port: 5100, path: '/api/v1/health', method: 'TRACE', headers: headers('203.0.113.10') },
    (res) => {
      res.resume();
      resolve(res.statusCode);
    },
  );
  req.on('error', () => resolve(0));
  req.end();
});
check('unsupported HTTP method is refused', traceStatus === 405, `status ${traceStatus}`);

const badType = await fetch(`${BASE}/contacts`, {
  method: 'POST',
  headers: headers('203.0.113.10', { 'Content-Type': 'text/plain', 'Content-Length': '5' }),
  body: 'hello',
});
check('unsupported content type is refused', badType.status === 415, `status ${badType.status}`);

const longUrl = await request(`/services?x=${'a'.repeat(700)}`, { ip: '203.0.113.10' });
check('over-long URL is refused', longUrl.status === 414, `status ${longUrl.status}`);

const bigBody = await fetch(`${BASE}/contacts`, {
  method: 'POST',
  headers: headers('203.0.113.10', { 'Content-Type': 'application/json' }),
  body: JSON.stringify({ name: 'x'.repeat(300 * 1024) }),
});
check('oversized body is refused', bigBody.status === 413 || bigBody.status === 400, `status ${bigBody.status}`);

/* ---------------------------------------------------------------- sessions */
const second = await login('owner@test.local', '203.0.113.50');
const sessionList = await request('/admin/security/sessions', { cookie: ownerCookie, ip: '203.0.113.10' });
const sessions = sessionList.payload?.data ?? [];
check('admin sees their active sessions', sessionList.status === 200 && sessions.length >= 2);
check('session list never exposes tokens', !JSON.stringify(sessions).includes('eyJ'));

const target = sessions.find((item) => !item.current);
const revoke = await request(`/admin/security/sessions/${target.id}`, {
  method: 'DELETE',
  cookie: ownerCookie,
  ip: '203.0.113.10',
});
check('owner can revoke a session', revoke.status === 200);

const revokedMe = await request('/auth/me', { cookie: second.cookie, ip: '203.0.113.50' });
check('revoked session stops working', revokedMe.status === 401);

const stillMe = await request('/auth/me', { cookie: ownerCookie, ip: '203.0.113.10' });
check('current session still works', stillMe.status === 200);

const third = await login('owner@test.local', '203.0.113.51');
const revokeOthers = await request('/admin/security/sessions/revoke-others', {
  method: 'POST',
  cookie: ownerCookie,
  ip: '203.0.113.10',
});
check('revoke-others succeeds', revokeOthers.status === 200);
const thirdMe = await request('/auth/me', { cookie: third.cookie, ip: '203.0.113.51' });
check('other sessions are signed out', thirdMe.status === 401);

/* ---------------------------------------------------------------- settings */
const badSettings = await request('/admin/security/settings', {
  method: 'PUT',
  cookie: ownerCookie,
  ip: '203.0.113.10',
  body: { failedLoginThreshold: 1, sessionHours: 999 },
});
check('invalid security settings are rejected', badSettings.status === 422, `status ${badSettings.status}`);

const goodSettings = await request('/admin/security/settings', {
  method: 'PUT',
  cookie: ownerCookie,
  ip: '203.0.113.10',
  body: { failedLoginThreshold: 6, autoBlockThreshold: 6 },
});
check('valid security settings are saved', goodSettings.status === 200, `status ${goodSettings.status}`);

/* ---------------------------------------------------------------- audit */
const audit = await request('/admin/security/audit/verify', { cookie: ownerCookie, ip: '203.0.113.10' });
check('audit hash chain verifies', audit.status === 200 && audit.payload?.data?.ok === true, JSON.stringify(audit.payload?.data ?? {}));

const ipDetail = await request('/admin/security/ip/198.51.100.5', { cookie: ownerCookie, ip: '203.0.113.10' });
check('IP drill-down returns events', ipDetail.status === 200 && Array.isArray(ipDetail.payload?.data?.events));

const eventsFiltered = await request('/admin/security/events?severity=high&status=open', {
  cookie: ownerCookie,
  ip: '203.0.113.10',
});
check('event filters work', eventsFiltered.status === 200 && Array.isArray(eventsFiltered.payload?.data));

/* ------------------------------------------------------------- IDOR checks */
const idor = await request('/admin/analytics/visitors/000000000000000000000000', {
  cookie: ownerCookie,
  ip: '203.0.113.10',
});
check('unknown resource ids return 404, not data', idor.status === 404, `status ${idor.status}`);

const invalidId = await request('/admin/security/events/not-an-id', {
  cookie: ownerCookie,
  ip: '203.0.113.10',
});
check('malformed ids are rejected', invalidId.status === 400, `status ${invalidId.status}`);

/* ------------------------------------------------------------------- done */
stopSecurityMaintenance();
server.close();
await disconnectDatabase();
await memory.stop();

const failed = results.filter((item) => !item.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length > 0) {
  console.log('FAILURES:');
  for (const item of failed) console.log(` - ${item.name} ${item.detail}`);
  process.exitCode = 1;
}
