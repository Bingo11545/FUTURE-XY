/*
 * Environment validation tests. Each case boots config/env.js in a fresh child
 * process with a controlled environment, so module-level validation is exercised
 * exactly as it is at startup.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const SECRET_A = 'test-session-9fJ2kLmQ7pXvB3nR8sT4wY6zA1cD5eG0hK';
const SECRET_B = 'test-cookie-3zQ8wE1rT6yU2iO5pA9sD4fG7hJ0kL8mN';

const KEY = [
  'NODE_ENV',
  'CLIENT_URL',
  'FRONTEND_URL',
  'ADMIN_URL',
  'SITE_URL',
  'BACKEND_PUBLIC_URL',
  'MONGODB_URI',
  'SESSION_SECRET',
  'COOKIE_SECRET',
  'JWT_SECRET',
  'TRUST_PROXY',
  'PORT',
  'ADMIN_EMAIL',
  'ADMIN_PASSWORD',
  'MAIL_FROM_ADDRESS',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_USER',
  'SMTP_PASS',
  'ANALYTICS_ENABLED',
  'ANALYTICS_CONSENT_REQUIRED',
  'ANALYTICS_SESSION_TIMEOUT_MINUTES',
  'NEWSLETTER_BATCH_SIZE',
  'NEWSLETTER_VERIFICATION_HOURS',
];

/** A complete production environment; individual cases override one value. */
const PRODUCTION = {
  NODE_ENV: 'production',
  CLIENT_URL: 'https://futurexy.com.et',
  ADMIN_URL: 'https://future-xy-9ya.vercel.app',
  SITE_URL: 'https://futurexy.com.et',
  BACKEND_PUBLIC_URL: 'https://future-xy.app.aletcloud.com',
  MONGODB_URI: 'mongodb+srv://app:secret@cluster.example.net/future-xy?retryWrites=true&w=majority',
  SESSION_SECRET: SECRET_A,
  COOKIE_SECRET: SECRET_B,
  JWT_SECRET: '',
  TRUST_PROXY: '1',
  PORT: '5000',
  ADMIN_EMAIL: '',
  ADMIN_PASSWORD: '',
  MAIL_FROM_ADDRESS: 'future.xy01@gmail.com',
  SMTP_HOST: '',
  SMTP_PORT: '',
  SMTP_USER: '',
  SMTP_PASS: '',
  ANALYTICS_ENABLED: '',
  ANALYTICS_CONSENT_REQUIRED: '',
  ANALYTICS_SESSION_TIMEOUT_MINUTES: '',
  NEWSLETTER_BATCH_SIZE: '',
  NEWSLETTER_VERIFICATION_HOURS: '',
  FRONTEND_URL: '',
};

const DEVELOPMENT = {
  ...PRODUCTION,
  NODE_ENV: 'development',
  CLIENT_URL: 'http://localhost:5173',
  ADMIN_URL: 'http://localhost:5174',
  SITE_URL: 'http://localhost:5173',
  BACKEND_PUBLIC_URL: 'http://127.0.0.1:5000',
  MONGODB_URI: '',
  TRUST_PROXY: '',
};

const PROBE = `
  const { env, publicEnv, allowedOrigins } = await import('./src/config/env.js');
  const serialized = JSON.parse(JSON.stringify(env));
  console.log(JSON.stringify({
    nodeEnv: env.nodeEnv,
    trustProxy: env.trustProxy,
    origins: allowedOrigins,
    serializedKeys: Object.keys(serialized),
    publicKeys: Object.keys(publicEnv),
  }));
`;

function cleanProcessEnv() {
  const copy = { ...process.env };
  for (const key of KEY) delete copy[key];
  return copy;
}

function run(overrides) {
  const environment = { ...cleanProcessEnv(), ...PRODUCTION, ...overrides };
  try {
    const stdout = execFileSync(process.execPath, ['--input-type=module', '-e', PROBE], {
      cwd: backendRoot,
      env: environment,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const lastLine = stdout.trim().split('\n').pop();
    return { ok: true, info: JSON.parse(lastLine) };
  } catch (error) {
    return { ok: false, error: String(error.stderr ?? error.message) };
  }
}

let passed = 0;
const failures = [];

function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    failures.push(name);
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

const expectOk = (name, overrides) => {
  const result = run(overrides);
  check(name, result.ok, result.error?.split('\n').find((line) => line.includes('[env]')));
  return result;
};

const expectFail = (name, overrides, pattern) => {
  const result = run(overrides);
  const message = result.error ?? '';
  check(
    name,
    !result.ok && pattern.test(message),
    result.ok ? 'started but should have thrown' : message.split('\n').find((line) => line.includes('[env]')),
  );
};

/* --------------------------------------------------------- valid configurations */

const production = expectOk('valid production configuration starts', {});
check(
  'production allowlist is exactly the configured origins',
  production.ok &&
    production.info.origins.length === 2 &&
    production.info.origins.includes('https://futurexy.com.et') &&
    production.info.origins.includes('https://future-xy-9ya.vercel.app'),
  JSON.stringify(production.info?.origins),
);
check(
  'production allowlist contains no loopback origin',
  production.ok && !production.info.origins.some((origin) => /localhost|127\.0\.0\.1/.test(origin)),
);
check(
  'serialised config never contains private values',
  production.ok &&
    !production.info.serializedKeys.includes('sessionSecret') &&
    !production.info.serializedKeys.includes('cookieSecret') &&
    !production.info.serializedKeys.includes('mongoUri'),
  JSON.stringify(production.info?.serializedKeys),
);
check(
  'public config exposes only public keys',
  production.ok &&
    production.info.publicKeys.every((key) =>
      ['nodeEnv', 'isProduction', 'siteUrl', 'clientUrl', 'adminUrl', 'backendPublicUrl', 'sessionCookieName'].includes(key),
    ),
  JSON.stringify(production.info?.publicKeys),
);

const development = expectOk('valid development configuration starts', DEVELOPMENT);
check(
  'development trust proxy defaults to 0 (no implicit trust)',
  development.ok && development.info.trustProxy === 0,
  String(development.info?.trustProxy),
);
check(
  'development expands loopback origins for Vite',
  development.ok &&
    development.info.origins.includes('http://localhost:5173') &&
    development.info.origins.includes('http://127.0.0.1:5173'),
  JSON.stringify(development.info?.origins),
);
expectOk('development allows an HTTP backend URL', DEVELOPMENT);

/* ---------------------------------------------------------------- HTTPS rules */

expectFail('production rejects an HTTP website origin', { CLIENT_URL: 'http://futurexy.com.et' }, /https/i);
expectFail('production rejects an HTTP admin origin', { ADMIN_URL: 'http://future-xy-9ya.vercel.app' }, /https/i);
expectFail('production rejects an HTTP site URL', { SITE_URL: 'http://futurexy.com.et' }, /https/i);
expectFail(
  'production rejects an HTTP BACKEND_PUBLIC_URL',
  { BACKEND_PUBLIC_URL: 'http://future-xy.app.aletcloud.com' },
  /https/i,
);

/* ------------------------------------------------------------- URL validation */

expectFail('malformed URL is rejected', { CLIENT_URL: 'not a url' }, /invalid URL/i);
expectFail('unsupported protocol is rejected', { CLIENT_URL: 'ftp://futurexy.com.et' }, /http:\/\/ or https:\/\//i);
expectFail('origin with a path is rejected', { CLIENT_URL: 'https://futurexy.com.et/app' }, /bare origin/i);
expectFail('wildcard origin is rejected', { CLIENT_URL: '*' }, /wildcard/i);
expectFail('credentials in a URL are rejected', { CLIENT_URL: 'https://u:p@futurexy.com.et' }, /credentials/i);

/* ------------------------------------------------------- production hardening */

expectFail('production rejects a localhost origin', { CLIENT_URL: 'https://localhost' }, /local address/i);
expectFail(
  'production rejects a private IP origin',
  { ADMIN_URL: 'https://192.168.1.10' },
  /private address/i,
);

/* ------------------------------------------------------------------ Mongo TLS */

expectFail(
  'production rejects plain mongodb:// without TLS',
  { MONGODB_URI: 'mongodb://user:pass@db.example.net:27017/future-xy' },
  /TLS/i,
);
expectOk('production accepts mongodb:// with tls=true', {
  MONGODB_URI: 'mongodb://user:pass@db.example.net:27017/future-xy?tls=true',
});
expectFail(
  'production rejects srv with tls=false',
  { MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.net/future-xy?tls=false' },
  /TLS/i,
);
expectFail(
  'certificate verification cannot be disabled',
  { MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.net/future-xy?tlsInsecure=true' },
  /certificate verification/i,
);
expectFail(
  'invalid hostname certificates cannot be allowed',
  { MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.net/future-xy?tlsAllowInvalidHostnames=true' },
  /certificate verification/i,
);
expectFail(
  'production requires MONGODB_URI',
  { MONGODB_URI: '' },
  /MONGODB_URI/i,
);

/* ---------------------------------------------------------------- trust proxy */

expectFail('production requires an explicit TRUST_PROXY', { TRUST_PROXY: '' }, /TRUST_PROXY/i);
expectFail('TRUST_PROXY=true is rejected', { TRUST_PROXY: 'true' }, /every address/i);
expectFail('TRUST_PROXY=0.0.0.0/0 is rejected', { TRUST_PROXY: '0.0.0.0/0' }, /every address/i);
expectFail('TRUST_PROXY rejects invalid CIDR', { TRUST_PROXY: 'nonsense' }, /invalid CIDR/i);
expectOk('TRUST_PROXY accepts a CIDR list', { TRUST_PROXY: '10.0.0.0/8,192.168.0.0/16' });

/* ------------------------------------------------------------------- secrets */

expectFail('placeholder secret is rejected', { SESSION_SECRET: 'replace-with-a-long-random-string' }, /placeholder/i);
expectFail('short secret is rejected', { SESSION_SECRET: 'short-secret' }, /at least 32/i);
expectFail('low-variety secret is rejected', { SESSION_SECRET: 'a'.repeat(48) }, /predictable/i);
expectFail('session and cookie secrets must differ', { COOKIE_SECRET: SECRET_A }, /must be different/i);
expectFail('missing cookie secret is rejected', { COOKIE_SECRET: '' }, /COOKIE_SECRET/);

/* ------------------------------------------------------- strict type coercion */

expectFail('invalid boolean is rejected', { ANALYTICS_ENABLED: 'maybe' }, /true, false, 1, 0, yes, no, on, off/i);
expectOk('accepts documented boolean spellings', { ANALYTICS_ENABLED: 'off', ANALYTICS_CONSENT_REQUIRED: 'yes' });
expectFail('malformed integer is rejected', { NEWSLETTER_BATCH_SIZE: '25abc' }, /whole number/i);
expectFail('out-of-range integer is rejected', { NEWSLETTER_BATCH_SIZE: '500' }, /between 1 and 100/i);
expectFail('fractional integer is rejected', { ANALYTICS_SESSION_TIMEOUT_MINUTES: '1.5' }, /whole number/i);
expectFail('invalid port is rejected', { PORT: '25abc' }, /TCP port/i);

/* ---------------------------------------------------------------------- done */

console.log(`\n${passed}/${passed + failures.length} environment checks passed`);
if (failures.length > 0) {
  console.log('FAILURES:');
  for (const name of failures) console.log(` - ${name}`);
  process.exitCode = 1;
}
