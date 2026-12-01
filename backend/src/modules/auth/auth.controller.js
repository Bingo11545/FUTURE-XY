import { env } from '../../config/env.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as authService from './auth.service.js';

const clearSessionCookie = (res) =>
  res.clearCookie(env.sessionCookieName, {
    ...authService.sessionCookieOptions,
    maxAge: undefined,
  });

const requestMeta = (req) => ({
  ip: req.ip,
  userAgent: req.get('user-agent') ?? '',
  req,
});

export const login = asyncHandler(async (req, res) => {
  const { token, admin, maxAgeMs } = await authService.login(req.validated ?? req.body, requestMeta(req));

  // The cookie lifetime matches the configured session hours, not a constant.
  res.cookie(env.sessionCookieName, token, {
    ...authService.sessionCookieOptions,
    maxAge: maxAgeMs ?? authService.sessionCookieOptions.maxAge,
  });

  return sendSuccess(res, { data: admin, message: 'Signed in successfully' });
});

export const logout = asyncHandler(async (req, res) => {
  await authService.revokeSession(req.cookies?.[env.sessionCookieName]);
  clearSessionCookie(res);
  return sendSuccess(res, { message: 'Signed out' });
});

export const me = asyncHandler(async (req, res) => {
  const admin = await authService.getAdminById(req.admin.id);
  return sendSuccess(res, { data: admin });
});

export const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.admin.id, req.validated ?? req.body, requestMeta(req));
  // The token version changed, so the current cookie is already invalid.
  clearSessionCookie(res);
  return sendSuccess(res, { message: 'Password changed. Sign in again with the new password.' });
});
