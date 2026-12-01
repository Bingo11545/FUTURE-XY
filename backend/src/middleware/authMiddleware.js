import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AdminModel } from '../models/Admin.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AdminSessionModel } from '../models/AdminSession.js';
import { getSecuritySettings } from '../security/settings.js';
import { roleHasPermission } from '../security/permissions.js';
import { EVENT_TYPES, recordSecurityEvent } from '../security/events.js';
import { clientIp } from '../utils/ipAddress.js';

const LAST_SEEN_WRITE_MS = 60_000;

/**
 * Verifies the HttpOnly session cookie, then the server-side session row that
 * the token's `jti` points at. A token alone is not enough: revoked, idle or
 * expired sessions stop working immediately even if the JWT is still valid.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[env.sessionCookieName];
  if (!token) throw ApiError.unauthorized('Please sign in');

  let payload;
  try {
    payload = jwt.verify(token, env.sessionSecret, {
      algorithms: ['HS256'],
      issuer: env.jwtIssuer,
      audience: env.jwtAudience,
    });
  } catch {
    throw ApiError.unauthorized('Session expired. Please sign in again.');
  }

  const now = new Date();
  const session = await AdminSessionModel.findOne({ sessionId: payload.jti });

  if (!session || session.revokedAt || session.expiresAt <= now) {
    // A validly signed token with no live session usually means a stale cookie.
    throw ApiError.unauthorized('Session expired. Please sign in again.');
  }

  const settings = await getSecuritySettings();
  const idleMs = (settings.adminSessionIdleMinutes ?? 120) * 60 * 1000;
  if (now.getTime() - new Date(session.lastSeenAt).getTime() > idleMs) {
    session.revokedAt = now;
    session.revokedReason = 'idle-timeout';
    await session.save();
    throw ApiError.unauthorized('Session expired after inactivity. Please sign in again.');
  }

  const admin = await AdminModel.findById(payload.sub)
    .select('name email role isActive tokenVersion')
    .lean();
  if (!admin || !admin.isActive) throw ApiError.unauthorized('Account is not active');

  const tokenVersion = Number(payload.tv ?? 0);
  const currentVersion = Number(admin.tokenVersion ?? 0);
  if (tokenVersion !== currentVersion) {
    throw ApiError.unauthorized('Session expired. Please sign in again.');
  }

  if (now.getTime() - new Date(session.lastSeenAt).getTime() > LAST_SEEN_WRITE_MS) {
    AdminSessionModel.updateOne({ _id: session._id }, { $set: { lastSeenAt: now } }).catch(() => {});
  }

  req.admin = {
    id: String(admin._id),
    name: admin.name,
    email: admin.email,
    role: admin.role,
    permissions: undefined,
  };
  req.sessionId = session.sessionId;
  req.sessionDoc = session;

  next();
});

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.admin || !roles.includes(req.admin.role)) {
    next(ApiError.forbidden());
    return;
  }
  next();
};

/** Destructive and owner-level operations. */
export const requireOwner = requireRole('owner');

/**
 * Permission gate. The role → permission map lives in security/permissions.js;
 * routes declare what they need instead of checking roles directly.
 */
export const requirePermission = (permission) => (req, _res, next) => {
  if (!req.admin) {
    next(ApiError.unauthorized());
    return;
  }

  if (roleHasPermission(req.admin.role, permission)) {
    next();
    return;
  }

  recordSecurityEvent({
    type: EVENT_TYPES.FORBIDDEN,
    severity: 'medium',
    action: 'monitor',
    req,
    ip: clientIp(req),
    admin: req.admin,
    description: `Role ${req.admin.role} lacks permission ${permission}`,
    meta: { permission },
  }).catch(() => {});

  next(ApiError.forbidden());
};
