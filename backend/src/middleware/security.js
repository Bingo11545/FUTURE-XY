import { apiError } from '@futurexy/shared/server';
import { clientIp, normalizeIp } from '../utils/ipAddress.js';
import { allowedOrigins } from '../config/env.js';
import { findBlockForIp, recordBlockHit, invalidateBlockCache } from '../security/blocks.js';
import { getSecuritySettings, peekSecuritySettings } from '../security/settings.js';
import { EVENT_TYPES, noteDetection, recordSecurityEvent } from '../security/events.js';
import { delayFor, penalize } from '../security/rateStore.js';

const BLOCKED_BODY = apiError('Forbidden', []);

function reject(res, statusCode, message = 'Request rejected') {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(statusCode).json(apiError(message, []));
}

const lastBlockEvent = new Map();

/**
 * Layer 1: refuse blocked addresses before any body parsing, validation or
 * database work happens. The response is deliberately generic so a blocked
 * visitor cannot learn which rule matched.
 */
export async function ipGuard(req, res, next) {
  try {
    const ip = clientIp(req);
    const rule = await findBlockForIp(ip);

    if (!rule) {
      next();
      return;
    }

    const last = lastBlockEvent.get(ip) ?? 0;
    if (Date.now() - last > 60_000) {
      lastBlockEvent.set(ip, Date.now());
      recordBlockHit(rule._id);
      recordSecurityEvent({
        type: EVENT_TYPES.IP_BLOCKED,
        severity: 'medium',
        action: 'block',
        req,
        ip,
        description: 'Blocked address attempted a request',
      }).catch(() => {});
    }

    res.setHeader('Cache-Control', 'no-store');
    res.status(403).json(BLOCKED_BODY);
  } catch (error) {
    // A broken block cache must not take the API down.
    console.error('[security] guard failed:', error.message);
    next();
  }
}

const ALLOWED_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'POST', 'PUT', 'PATCH', 'DELETE']);

const SUSPICIOUS_PATHS = [
  /(^|\/)\.(env|git|svn|hg|aws|ssh|htaccess)/i,
  /(^|\/)(wp-admin|wp-login|wp-content|xmlrpc\.php|phpmyadmin|adminer|myadmin)/i,
  /(^|\/)(vendor\/phpunit|actuator|server-status|\.well-known\/security\.txt\.bak)/i,
  /(^|\/)(etc\/passwd|proc\/self|windows\/win\.ini)/i,
  /\.(php|asp|aspx|jsp|cgi|sh|bak|sql|old|swp)(\?|$)/i,
  /(\.\.(%2f|\/)){2,}/i,
  /%00|\0/,
  /(^|\/)(cgi-bin|boaform|hnap1|GponForm)/i,
];

const INJECTION_PATTERNS = [
  /<script\b/i,
  /javascript\s*:/i,
  /\bon(error|load|click)\s*=/i,
  /union\s+(all\s+)?select\b/i,
  /('\s*or\s*'?\d|"\s*or\s*"?\d|or\s+1\s*=\s*1)/i,
  /(\$where|\$ne|\$gt|\$regex)\s*:/i,
  /\b(sleep|benchmark|pg_sleep)\s*\(/i,
  /(;|\|)\s*(cat|wget|curl|nc|bash|sh)\s+/i,
  /\$\{jndi:/i,
];

const SCANNER_UA =
  /(nikto|sqlmap|nmap|masscan|zgrab|acunetix|nessus|dirbuster|gobuster|wpscan|python-requests|go-http-client|libwww-perl|curl\/|wget\/)/i;
const AUTOMATION_UA = /(headlesschrome|phantomjs|puppeteer|playwright|selenium)/i;
const SEARCH_BOT_UA = /(googlebot|bingbot|duckduckbot|yandexbot|baiduspider|applebot|slurp)/i;

/** Layer 2: reject malformed or abusive request shapes cheaply. */
export async function requestFirewall(req, res, next) {
  // Express 4 does not catch rejected promises in middleware. A settings read
  // failure must not leave the request hanging, so fall back to defaults.
  let settings = {};
  try {
    settings = (await getSecuritySettings()) ?? {};
  } catch (error) {
    console.error('[security] firewall settings read failed:', error.message);
  }

  if (!ALLOWED_METHODS.has(req.method)) {
    res.setHeader('Allow', [...ALLOWED_METHODS].join(', '));
    reject(res, 405, 'Method not allowed');
    return;
  }

  if (req.get('x-http-method-override') || req.get('x-method-override')) {
    recordSecurityEvent({
      type: EVENT_TYPES.MALFORMED,
      severity: 'medium',
      action: 'monitor',
      req,
      description: 'Method override header rejected',
    }).catch(() => {});
    reject(res, 400);
    return;
  }

  const maxUrlLength = settings.maxUrlLength ?? 512;
  if (req.originalUrl.length > maxUrlLength) {
    recordSecurityEvent({
      type: EVENT_TYPES.MALFORMED,
      severity: 'low',
      action: 'monitor',
      req,
      description: 'URL longer than allowed',
      meta: { length: req.originalUrl.length },
    }).catch(() => {});
    reject(res, 414, 'Request URI too long');
    return;
  }

  const contentLength = Number(req.get('content-length') ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 256 * 1024) {
    reject(res, 413, 'Request body too large');
    return;
  }

  if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.originalUrl.startsWith('/api/')) {
    const type = String(req.get('content-type') ?? '').toLowerCase();
    const hasBody = contentLength > 0 || Boolean(req.get('transfer-encoding'));
    if (hasBody && !type.includes('application/json')) {
      recordSecurityEvent({
        type: EVENT_TYPES.MALFORMED,
        severity: 'low',
        action: 'monitor',
        req,
        description: 'Unsupported content type',
        meta: { contentType: type.slice(0, 60) },
      }).catch(() => {});
      reject(res, 415, 'Unsupported content type');
      return;
    }
  }

  // Node keeps the socket open by default; cap slow-loris style requests.
  const timeoutMs = Math.max(5000, (settings.requestTimeoutSeconds ?? 20) * 1000);
  req.setTimeout(timeoutMs, () => {
    if (!res.headersSent) reject(res, 408, 'Request timeout');
    req.destroy();
  });

  // Layer 3 (polite): slow down addresses that are already misbehaving.
  const delay = delayFor(clientIp(req), settings.progressiveDelayEnabled !== false);
  if (delay > 0) {
    setTimeout(next, delay);
    return;
  }

  next();
}

function scanValue(value, patterns) {
  const text = String(value ?? '');
  if (!text) return null;
  const sample = text.length > 2048 ? text.slice(0, 2048) : text;
  return patterns.find((pattern) => pattern.test(sample)) ?? null;
}

function bodySample(req) {
  if (!req.body || typeof req.body !== 'object') return '';
  try {
    return JSON.stringify(req.body).slice(0, 2048);
  } catch {
    return '';
  }
}

/**
 * Layer 4: pattern detection. Findings are recorded and, when they repeat,
 * escalated by the auto-response engine. Nothing here blocks on a single hit.
 */
export function securityMonitor(req, _res, next) {
  const settings = peekSecuritySettings();
  const ip = clientIp(req);
  const target = `${req.originalUrl}`;
  const pathOnly = target.split('?')[0];

  const pathMatch = scanValue(decodeURIComponentSafe(pathOnly), SUSPICIOUS_PATHS);
  if (pathMatch) {
    flag(req, EVENT_TYPES.SCAN, 'medium', 'Sensitive path probe', {
      pattern: String(pathMatch),
      path: pathOnly.slice(0, 200),
    });
  }

  const injectionMatch =
    scanValue(decodeURIComponentSafe(target), INJECTION_PATTERNS) ??
    scanValue(bodySample(req), INJECTION_PATTERNS);

  if (injectionMatch) {
    flag(req, EVENT_TYPES.INJECTION, 'high', 'Injection pattern in request', {
      pattern: String(injectionMatch),
    });
  }

  // Health probes are usually curl or a monitor; flagging them would bury real
  // findings under noise and could auto-block uptime monitoring.
  const isHealthProbe = /^\/(?:api\/v1\/)?(?:health|healthz|ready|readyz)$/.test(pathOnly);

  if (settings?.botProtectionEnabled !== false && !isHealthProbe) {
    const userAgent = String(req.get('user-agent') ?? '');
    if (SCANNER_UA.test(userAgent)) {
      flag(req, EVENT_TYPES.BOT, 'medium', 'Security scanner user agent', {
        userAgent: userAgent.slice(0, 120),
      });
    } else if (AUTOMATION_UA.test(userAgent) && !SEARCH_BOT_UA.test(userAgent)) {
      // Headless browsers are common for legitimate testing, so this is only
      // recorded for admin/API traffic and never blocked on its own.
      if (pathOnly.startsWith('/api/')) {
        flag(req, EVENT_TYPES.BOT, 'low', 'Automated client on API', {
          userAgent: userAgent.slice(0, 120),
        });
      }
    }
  }

  next();
}

function decodeURIComponentSafe(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function flag(req, type, severity, description, meta) {
  const ip = clientIp(req);

  noteDetection(req, type, { severity, description, meta })
    .then((result) => {
      if (!result || result.level < 2) return;
      penalize(normalizeIp(ip), 5 * 60_000);
      invalidateBlockCache();
    })
    .catch(() => {});
}

/** Public helper for limiters and controllers that already know the request. */
export function noteViolation(req, type, options = {}) {
  const ip = clientIp(req);
  penalize(normalizeIp(ip), 5 * 60_000);

  noteDetection(req, type, {
    severity: options.severity ?? 'medium',
    action: 'throttle',
    description: options.description ?? 'Rate limit exceeded',
    meta: options.meta ?? null,
  })
    .then(() => invalidateBlockCache())
    .catch(() => {});
}

/**
 * Admin reads (analytics exports, JSON) reject cross-site navigations and
 * untrusted origins. Cross-site CORS fetches from the allowlisted admin
 * origin are permitted so separate-domain deployments (e.g. Vercel + API host)
 * work while browser-enforced CORS still blocks third-party sites.
 */
export function rejectCrossSiteReads(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    next();
    return;
  }

  const site = String(req.get('sec-fetch-site') ?? '').toLowerCase();
  const origin = req.get('origin') ?? '';
  const mode = String(req.get('sec-fetch-mode') ?? '').toLowerCase();

  if (site === 'cross-site' && (!origin || !allowedOrigins.includes(origin) || (mode && mode !== 'cors'))) {
    reject(res, 403, 'Cross-site request blocked');
    return;
  }

  next();
}
