import { Router } from 'express';
import { requireAuth, requireOwner, requirePermission } from '../../middleware/authMiddleware.js';
import { PERMISSIONS } from '../../security/permissions.js';
import { analyticsLimiter } from '../../middleware/rateLimiter.js';
import { noStore } from '../../middleware/noStore.js';
import {
  exportCsv,
  getSettings,
  getVisitor,
  listVisitors,
  overview,
  pages,
  publicConfig,
  removeData,
  sources,
  track,
  updateSettings,
} from './analytics.controller.js';

/** Public surface: the consent-gated tracker on the website. */
export const analyticsRouter = Router();
analyticsRouter.get('/config', publicConfig);
analyticsRouter.post('/track', analyticsLimiter, track);

/** Admin surface: mounted under /admin, so every route needs a session cookie. */
export const adminAnalyticsRouter = Router();
adminAnalyticsRouter.use(requireAuth);
adminAnalyticsRouter.use(noStore);

// Raw visitor data is personal data: viewing it needs analytics.view, which
// every operational role has but which can be removed from a role centrally.
adminAnalyticsRouter.get('/overview', requirePermission(PERMISSIONS.ANALYTICS_VIEW), overview);
adminAnalyticsRouter.get('/visitors', requirePermission(PERMISSIONS.ANALYTICS_VIEW), listVisitors);
adminAnalyticsRouter.get(
  '/visitors/:id',
  requirePermission(PERMISSIONS.ANALYTICS_VIEW),
  getVisitor,
);
adminAnalyticsRouter.get('/pages', requirePermission(PERMISSIONS.ANALYTICS_VIEW), pages);
adminAnalyticsRouter.get('/sources', requirePermission(PERMISSIONS.ANALYTICS_VIEW), sources);

adminAnalyticsRouter.get('/settings', requirePermission(PERMISSIONS.ANALYTICS_VIEW), getSettings);
adminAnalyticsRouter.put('/settings', requireOwner, updateSettings);

// Exports contain raw IP addresses, so they are owner-only and audited.
adminAnalyticsRouter.get('/export', requireOwner, exportCsv);

// Destructive: removes collected analytics. Owner-only and audited.
adminAnalyticsRouter.delete('/data', requireOwner, removeData);
