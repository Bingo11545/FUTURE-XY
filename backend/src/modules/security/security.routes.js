import { Router } from 'express';
import { requireAuth, requireOwner, requirePermission } from '../../middleware/authMiddleware.js';
import { noStore } from '../../middleware/noStore.js';
import { rejectCrossSiteReads } from '../../middleware/security.js';
import { PERMISSIONS } from '../../security/permissions.js';
import { validateBlockPayload } from './security.validation.js';
import {
  blockFromVisitor,
  createBlock,
  createTrusted,
  editBlock,
  getEvent,
  getSettings,
  handleEvent,
  ipDetail,
  listEvents,
  listRules,
  overview,
  revokeOtherSessions,
  revokeSession,
  sessions,
  unblock,
  updateSettings,
  verifyAudit,
} from './security.controller.js';

/**
 * Security Center API. Mounted under /admin/security, so a valid session is
 * required for every route; each one additionally declares a permission.
 */
export const securityRouter = Router();

securityRouter.use(requireAuth);
securityRouter.use(noStore);
securityRouter.use(rejectCrossSiteReads);

securityRouter.get('/overview', requirePermission(PERMISSIONS.SECURITY_VIEW), overview);

securityRouter.get('/events', requirePermission(PERMISSIONS.SECURITY_VIEW), listEvents);
securityRouter.get('/events/:id', requirePermission(PERMISSIONS.SECURITY_VIEW), getEvent);
securityRouter.patch('/events/:id', requirePermission(PERMISSIONS.SECURITY_MANAGE), handleEvent);

securityRouter.get('/ip/:ip', requirePermission(PERMISSIONS.SECURITY_VIEW), ipDetail);

securityRouter.get('/blocks', requirePermission(PERMISSIONS.SECURITY_VIEW), listRules);
securityRouter.post(
  '/blocks',
  requirePermission(PERMISSIONS.SECURITY_BLOCKS),
  (req, _res, next) => {
    try {
      req.body = validateBlockPayload(req.body);
      next();
    } catch (error) {
      next(error);
    }
  },
  createBlock,
);
securityRouter.patch('/blocks/:id', requirePermission(PERMISSIONS.SECURITY_BLOCKS), editBlock);
securityRouter.delete('/blocks/:id', requirePermission(PERMISSIONS.SECURITY_BLOCKS), unblock);

securityRouter.get('/trusted', requirePermission(PERMISSIONS.SECURITY_VIEW), listRules);
securityRouter.post('/trusted', requirePermission(PERMISSIONS.SECURITY_BLOCKS), createTrusted);
securityRouter.delete('/trusted/:id', requirePermission(PERMISSIONS.SECURITY_BLOCKS), unblock);

// Quick action from the visitor analytics modal.
securityRouter.post('/block-visitor', requirePermission(PERMISSIONS.SECURITY_BLOCKS), blockFromVisitor);

// Any signed-in admin can see and end their own sessions; full visibility is
// gated by role inside the service.
securityRouter.get('/sessions', sessions);
securityRouter.delete('/sessions/:id', revokeSession);
securityRouter.post('/sessions/revoke-others', revokeOtherSessions);

securityRouter.get('/settings', requirePermission(PERMISSIONS.SECURITY_VIEW), getSettings);
securityRouter.put('/settings', requireOwner, requirePermission(PERMISSIONS.SECURITY_MANAGE), updateSettings);

securityRouter.get('/audit/verify', requireOwner, verifyAudit);
