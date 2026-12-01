import { Router } from 'express';
import { loginLimiter, passwordLimiter } from '../../middleware/rateLimiter.js';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { noStore } from '../../middleware/noStore.js';
import { changePasswordSchema, loginSchema } from './auth.validation.js';
import { changePassword, login, logout, me } from './auth.controller.js';

export const authRouter = Router();

// Sign-in state and account data must never sit in a shared cache.
authRouter.use(noStore);

authRouter.post('/login', loginLimiter, validateRequest(loginSchema), login);
authRouter.post('/logout', logout);
authRouter.get('/me', requireAuth, me);
authRouter.post(
  '/password',
  requireAuth,
  passwordLimiter,
  validateRequest(changePasswordSchema),
  changePassword,
);
