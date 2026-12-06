import rateLimit from 'express-rate-limit';
import { peekSecuritySettings } from '../security/settings.js';
import { EVENT_TYPES } from '../security/events.js';
import { noteViolation } from './security.js';

const jsonLimit = (message) => ({ success: false, message, errors: [], data: null, pagination: null });

/**
 * Limits are read from the security settings cache so an owner can tighten them
 * without a restart. Until the cache is warm the defaults apply.
 */
const configured = (key, fallback) => () => {
  const settings = peekSecuritySettings();
  const value = Number(settings?.[key]);
  return Number.isInteger(value) && value > 0 ? value : fallback;
};

/** Every limiter shares the same detection path, so abuse is visible in the feed. */
const onLimit = (type, message) => (req, res) => {
  noteViolation(req, type, { description: message });
  res.status(429).json(jsonLimit(message));
};

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: configured('generalRateLimit', 400),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: onLimit(EVENT_TYPES.RATE_LIMIT, 'Too many requests. Please try again shortly.'),
});

export const formLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: onLimit(EVENT_TYPES.RATE_LIMIT, 'You have already sent several messages. Please email us directly.'),
});

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: configured('loginRateLimit', 10),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  // Only failed sign-ins consume the budget; normal sessions are not penalised.
  skipSuccessfulRequests: true,
  handler: onLimit(EVENT_TYPES.LOGIN_FAILED, 'Too many sign-in attempts. Try again in a few minutes.'),
});

/** Caps state-changing admin traffic without counting dashboard reads. */
export const adminWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 80,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS',
  handler: onLimit(EVENT_TYPES.RATE_LIMIT, 'Too many changes in a short time. Please wait a moment.'),
});

/**
 * Public tracking endpoint. One page view per navigation is expected, so this
 * budget is generous for real visitors but stops scripted flooding.
 */
export const analyticsLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => req.method === 'OPTIONS',
  handler: onLimit(EVENT_TYPES.RATE_LIMIT, 'Too many analytics events. Please slow down.'),
});

export const newsletterLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: onLimit(EVENT_TYPES.RATE_LIMIT, 'Too many subscription requests. Please try again later.'),
});

export const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: onLimit(EVENT_TYPES.RATE_LIMIT, 'Too many password attempts. Try again later.'),
});
