import { allowedOrigins, env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function requestOrigin(req) {
  const origin = req.get('origin');
  if (origin) return origin;

  const referer = req.get('referer');
  if (!referer) return '';

  try {
    return new URL(referer).origin;
  } catch {
    return 'invalid';
  }
}

/**
 * The session cookie is SameSite=None in production (the dashboard lives on a
 * different origin), so cookies alone cannot prove a request came from our
 * own pages. Every state-changing request must carry an Origin/Referer that is
 * on the allowlist; cookie-bearing requests with no origin at all are rejected.
 * Non-browser clients without a session (server-to-server calls) still work.
 *
 * Sec-Fetch-Site adds a second, browser-generated signal that a page cannot
 * forge: a cross-site write is refused even if its Origin somehow matched.
 */
export function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const source = requestOrigin(req);
  const site = String(req.get('sec-fetch-site') ?? '').toLowerCase();
  const mode = String(req.get('sec-fetch-mode') ?? '').toLowerCase();

  // Allow cross-site CORS requests only when the browser-enforced Origin matches our allowlist.
  if (site === 'cross-site' && (!source || !allowedOrigins.includes(source) || (mode && mode !== 'cors'))) {
    next(ApiError.forbidden('Cross-site request blocked'));
    return;
  }

  if (source && allowedOrigins.includes(source)) {
    next();
    return;
  }

  if (source) {
    next(ApiError.forbidden('Request origin is not allowed'));
    return;
  }

  if (req.cookies?.[env.sessionCookieName]) {
    next(ApiError.forbidden('Missing request origin'));
    return;
  }

  next();
}
