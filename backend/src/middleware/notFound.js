import { ApiError } from '../utils/ApiError.js';
import { EVENT_TYPES, noteDetection } from '../security/events.js';

const SCAN_HINTS = [
  /\.(php|asp|aspx|jsp|cgi|env|git|sql|bak)$/i,
  /(^|\/)(wp-admin|wp-login|phpmyadmin|adminer|xmlrpc)/i,
  /(^|\/)(\.env|\.git|config\.json|backup)/i,
];

/**
 * Unknown routes answer with the standard envelope. Requests that look like
 * endpoint enumeration are recorded so repeated scanning escalates on its own.
 */
export function notFound(req, _res, next) {
  const path = req.path ?? '';

  if (req.originalUrl.startsWith('/api/') || SCAN_HINTS.some((pattern) => pattern.test(path))) {
    noteDetection(req, EVENT_TYPES.SCAN, {
      severity: 'low',
      description: 'Unknown endpoint requested',
      meta: { path: path.slice(0, 200) },
    }).catch(() => {});
  }

  next(ApiError.notFound('Endpoint not found'));
}
