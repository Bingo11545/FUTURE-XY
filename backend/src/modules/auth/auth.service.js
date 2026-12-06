import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { assertValidSeedAdminCredentials, env } from '../../config/env.js';
import { AdminModel } from '../../models/Admin.js';
import { AdminSessionModel } from '../../models/AdminSession.js';
import { ApiError } from '../../utils/ApiError.js';
import { recordAudit } from '../../utils/audit.js';
import { parseUserAgent } from '../../utils/userAgent.js';
import { normalizeIp } from '../../utils/ipAddress.js';
import { getSecuritySettings } from '../../security/settings.js';
import { permissionsForRole } from '../../security/permissions.js';
import { EVENT_TYPES, recordSecurityEvent } from '../../security/events.js';

const PASSWORD_MIN_LENGTH = 10;
const PASSWORD_MAX_LENGTH = 128;

// Compared against when the email does not exist, so response timing does not
// reveal whether an account is registered.
const DUMMY_HASH = bcrypt.hashSync('future-xy-timing-placeholder', 12);

const isHttpsDeployment =
  env.isProduction ||
  /^https:\/\//i.test(env.adminUrl) ||
  /^https:\/\//i.test(env.clientUrl);

export const sessionCookieOptions = {
  httpOnly: true,
  secure: isHttpsDeployment,
  // The admin app is deployed on a separate origin, so HTTPS deployments need None.
  sameSite: isHttpsDeployment ? 'none' : 'lax',
  path: '/',
  maxAge: env.sessionMaxAgeMs,
};

const toPublicAdmin = (admin) => ({
  id: String(admin._id),
  name: admin.name,
  email: admin.email,
  role: admin.role,
  permissions: permissionsForRole(admin.role),
  lastLoginAt: admin.lastLoginAt ?? null,
});

function assertStrongPassword(password) {
  const value = String(password ?? '');
  const errors = [];

  if (value.length < PASSWORD_MIN_LENGTH) {
    errors.push({ field: 'newPassword', message: `Use at least ${PASSWORD_MIN_LENGTH} characters` });
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    errors.push({ field: 'newPassword', message: `Keep the password under ${PASSWORD_MAX_LENGTH} characters` });
  }
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    errors.push({ field: 'newPassword', message: 'Use at least one letter and one number' });
  }

  if (errors.length > 0) throw ApiError.validation('Validation failed', errors);
}

function geoFromRequest(req) {
  const country = String(
    req?.get?.('cf-ipcountry') ?? req?.get?.('x-vercel-ip-country') ?? '',
  )
    .trim()
    .toUpperCase();
  const city = String(req?.get?.('cf-ipcity') ?? req?.get?.('x-vercel-ip-city') ?? '').slice(0, 120);

  return {
    country: /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : '',
    city,
  };
}

/** Small progressive delay: slow brute force down without punishing one typo. */
async function progressiveDelay(attempts, enabled) {
  if (!enabled || attempts <= 0) return;
  const wait = Math.min(2000, 250 * attempts);
  await new Promise((resolve) => setTimeout(resolve, wait));
}

export async function createSession(admin, context = {}) {
  const settings = await getSecuritySettings();
  const sessionId = randomUUID();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + (settings.sessionHours ?? 8) * 60 * 60 * 1000);
  const { browser, os, device } = parseUserAgent(context.userAgent ?? '');

  await AdminSessionModel.create({
    sessionId,
    admin: admin._id,
    adminEmail: admin.email,
    role: admin.role,
    ip: normalizeIp(context.ip ?? '') || '',
    ...geoFromRequest(context.req),
    userAgent: String(context.userAgent ?? '').slice(0, 300),
    browser,
    os,
    device,
    createdAt: now,
    lastSeenAt: now,
    expiresAt,
    purgeAt: new Date(expiresAt.getTime() + 30 * 24 * 60 * 60 * 1000),
  });

  // A sign-in from an address this account has never used is worth surfacing.
  const recent = await AdminSessionModel.find({
    admin: admin._id,
    sessionId: { $ne: sessionId },
  })
    .sort({ createdAt: -1 })
    .limit(10)
    .select('ip')
    .lean();

  const currentIp = normalizeIp(context.ip ?? '');
  if (recent.length > 0 && currentIp && !recent.some((row) => row.ip === currentIp)) {
    await recordSecurityEvent({
      type: EVENT_TYPES.LOGIN_NEW_IP,
      severity: 'medium',
      action: 'monitor',
      req: context.req,
      ip: currentIp,
      admin: { id: String(admin._id), email: admin.email },
      description: 'Admin signed in from a new address',
      dedupe: false,
    });
  }

  return { sessionId, expiresAt };
}

/** Verifies credentials and returns a signed session token. */
export async function login({ email, password }, context = {}) {
  const settings = await getSecuritySettings();
  const normalizedEmail = String(email).toLowerCase().trim();
  const auditBase = { actorEmail: normalizedEmail, ip: context.ip, userAgent: context.userAgent };

  const admin = await AdminModel.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!admin || !admin.isActive) {
    // Burn the same time as a real comparison, then fail generically.
    await bcrypt.compare(String(password ?? ''), DUMMY_HASH);
    await recordAudit({ ...auditBase, action: 'auth.login.failed' });
    await recordSecurityEvent({
      type: EVENT_TYPES.LOGIN_FAILED,
      severity: 'medium',
      action: 'monitor',
      req: context.req,
      ip: context.ip,
      description: 'Failed sign-in for unknown or inactive account',
    });
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (admin.lockedUntil && admin.lockedUntil.getTime() > Date.now()) {
    await recordAudit({
      ...auditBase,
      action: 'auth.login.locked',
      actor: admin._id,
      role: admin.role,
    });
    await recordSecurityEvent({
      type: EVENT_TYPES.LOGIN_LOCKED,
      severity: 'high',
      action: 'throttle',
      req: context.req,
      ip: context.ip,
      admin: { id: String(admin._id), email: admin.email },
      description: 'Sign-in attempted on a locked account',
    });
    throw new ApiError(429, 'Too many sign-in attempts. Please try again later.');
  }

  // An expired lock starts a fresh attempt window.
  if (admin.lockedUntil) {
    admin.lockedUntil = null;
    admin.failedLoginAttempts = 0;
  }

  await progressiveDelay(admin.failedLoginAttempts ?? 0, settings.progressiveDelayEnabled);

  const matches = await bcrypt.compare(String(password ?? ''), admin.passwordHash);

  if (!matches) {
    admin.failedLoginAttempts = (admin.failedLoginAttempts ?? 0) + 1;
    if (admin.failedLoginAttempts >= (settings.failedLoginThreshold ?? 5)) {
      admin.lockedUntil = new Date(Date.now() + (settings.loginLockMinutes ?? 15) * 60 * 1000);
    }
    await admin.save();

    await recordAudit({
      ...auditBase,
      action: 'auth.login.failed',
      actor: admin._id,
      role: admin.role,
    });
    await recordSecurityEvent({
      type: EVENT_TYPES.LOGIN_FAILED,
      severity: admin.failedLoginAttempts >= 3 ? 'high' : 'medium',
      action: 'monitor',
      req: context.req,
      ip: context.ip,
      admin: { id: String(admin._id), email: admin.email },
      description: `Failed sign-in (${admin.failedLoginAttempts} in a row)`,
    });
    throw ApiError.unauthorized('Invalid email or password');
  }

  admin.failedLoginAttempts = 0;
  admin.lockedUntil = null;
  admin.lastLoginAt = new Date();
  await admin.save();

  const { sessionId, expiresAt } = await createSession(admin, { ...context, req: context.req });

  const token = jwt.sign(
    { sub: String(admin._id), role: admin.role, tv: admin.tokenVersion ?? 0, jti: sessionId },
    env.sessionSecret,
    {
      expiresIn: `${settings.sessionHours ?? 8}h`,
      algorithm: 'HS256',
      issuer: env.jwtIssuer,
      audience: env.jwtAudience,
    },
  );

  await recordAudit({
    ...auditBase,
    action: 'auth.login.success',
    actor: admin._id,
    role: admin.role,
  });
  await recordSecurityEvent({
    type: EVENT_TYPES.LOGIN_SUCCESS,
    severity: 'low',
    action: 'allow',
    req: context.req,
    ip: context.ip,
    admin: { id: String(admin._id), email: admin.email },
    description: 'Admin signed in',
    dedupe: false,
  });

  return {
    token,
    admin: toPublicAdmin(admin),
    session: { id: sessionId, expiresAt },
    maxAgeMs: Math.max(
      60_000,
      Math.min(env.sessionMaxAgeMs, expiresAt.getTime() - Date.now()),
    ),
  };
}

/**
 * Revokes only the presented session. Other devices stay signed in, which is
 * what the session manager promises; password changes revoke everything.
 */
export async function revokeSession(token) {
  if (!token) return;

  let payload;
  try {
    payload = jwt.verify(token, env.sessionSecret, {
      algorithms: ['HS256'],
      issuer: env.jwtIssuer,
      audience: env.jwtAudience,
    });
  } catch {
    return;
  }

  if (!payload.jti) return;

  await AdminSessionModel.updateOne(
    { sessionId: payload.jti, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: 'logout' } },
  ).catch(() => {});
}

export async function getAdminById(id) {
  const admin = await AdminModel.findById(id).select('name email role lastLoginAt').lean();
  if (!admin) throw ApiError.unauthorized('Account no longer exists');
  return toPublicAdmin(admin);
}

export async function changePassword(adminId, { currentPassword, newPassword }, context = {}) {
  assertStrongPassword(newPassword);

  const admin = await AdminModel.findById(adminId).select('+passwordHash');
  if (!admin) throw ApiError.unauthorized();

  const matches = await bcrypt.compare(String(currentPassword ?? ''), admin.passwordHash);
  if (!matches) {
    await recordSecurityEvent({
      type: EVENT_TYPES.PASSWORD_CHANGED,
      severity: 'medium',
      action: 'monitor',
      req: context.req,
      ip: context.ip,
      admin: { id: String(admin._id), email: admin.email },
      description: 'Password change rejected: current password incorrect',
    });
    throw ApiError.badRequest('Current password is incorrect');
  }

  const sameAsCurrent = await bcrypt.compare(String(newPassword), admin.passwordHash);
  if (sameAsCurrent) {
    throw ApiError.validation('Validation failed', [
      { field: 'newPassword', message: 'Choose a password you have not used here before' },
    ]);
  }

  admin.passwordHash = await bcrypt.hash(String(newPassword), 12);
  admin.passwordChangedAt = new Date();
  admin.failedLoginAttempts = 0;
  admin.lockedUntil = null;
  // Every existing cookie stops working after a password change.
  admin.tokenVersion = (admin.tokenVersion ?? 0) + 1;
  await admin.save();

  await AdminSessionModel.updateMany(
    { admin: admin._id, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: 'password-changed' } },
  ).catch(() => {});

  await recordAudit({
    action: 'auth.password.changed',
    actor: admin._id,
    actorEmail: admin.email,
    role: admin.role,
    ip: context.ip,
    userAgent: context.userAgent,
  });
  await recordSecurityEvent({
    type: EVENT_TYPES.PASSWORD_CHANGED,
    severity: 'high',
    action: 'allow',
    req: context.req,
    ip: context.ip,
    admin: { id: String(admin._id), email: admin.email },
    description: 'Password changed; all sessions revoked',
    dedupe: false,
  });
}

/** Creates the first admin from environment values; never exposed as an endpoint. */
export async function ensureSeedAdmin() {
  const email = env.admin.email.toLowerCase().trim();
  if (email) {
    const existingByEmail = await AdminModel.findOne({ email });
    if (existingByEmail) return { created: false, id: String(existingByEmail._id) };
  }

  const existingAny = await AdminModel.findOne().select('_id').lean();
  if (existingAny) return { created: false, id: String(existingAny._id) };

  assertValidSeedAdminCredentials(env.admin.email, env.admin.password);

  const passwordHash = await bcrypt.hash(env.admin.password, 12);
  const admin = await AdminModel.create({
    name: env.admin.name,
    email,
    passwordHash,
    role: 'owner',
  });

  return { created: true, id: String(admin._id) };
}
