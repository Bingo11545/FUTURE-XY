import { Router } from 'express';
import { CONTACT_STATUSES } from '@futurexy/shared/server';
import { databaseState } from '../config/database.js';
import { requireAuth, requireOwner, requirePermission } from '../middleware/authMiddleware.js';
import { noStore } from '../middleware/noStore.js';
import { adminWriteLimiter } from '../middleware/rateLimiter.js';
import { rejectCrossSiteReads } from '../middleware/security.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPagination, sendSuccess } from '../utils/ApiResponse.js';
import { buildListQuery } from '../utils/listQuery.js';
import { auditAdminActions } from '../utils/audit.js';
import { AuditLogModel } from '../models/AuditLog.js';
import { PERMISSIONS } from '../security/permissions.js';
import { settingsRouter, adminSettingsRouter } from '../modules/settings/settings.routes.js';
import { authRouter } from '../modules/auth/auth.routes.js';
import { serviceRouter, adminServiceRouter } from '../modules/services/service.routes.js';
import { productRouter, adminProductRouter } from '../modules/products/product.routes.js';
import { offerRouter, adminOfferRouter } from '../modules/offers/offer.routes.js';
import { orderRouter, adminOrderRouter } from '../modules/orders/order.routes.js';
import { contactRouter } from '../modules/contacts/contact.routes.js';
import { newsletterRouter } from '../modules/newsletter/newsletter.routes.js';
import { systemUpdateRouter } from '../modules/systemUpdates/systemUpdate.routes.js';
import { systemUpdateAdminRouter } from '../modules/systemUpdates/systemUpdate.admin.routes.js';
import { newsletterAdminRouter } from '../modules/newsletter/newsletter.admin.routes.js';
import {
  list as listMessages,
  getOne as getContactMessage,
  stats as contactStats,
  updateStatus,
  addNote as addContactNote,
  retry as retryContactNotification,
  remove as deleteContactMessage,
  exportCsv as exportContactCsv,
} from '../modules/contacts/contact.controller.js';
import { dashboardRouter } from '../modules/dashboard/dashboard.routes.js';
import { adminAnalyticsRouter, analyticsRouter } from '../modules/analytics/analytics.routes.js';
import { securityRouter } from '../modules/security/security.routes.js';
import { getDynamicSitemap, getDynamicSitemapPage } from '../modules/seo/sitemap.js';

export const apiRouter = Router();

apiRouter.get('/sitemap.xml', getDynamicSitemap);
// Only reachable when the catalog exceeds one sitemap; the index links here.
apiRouter.get('/sitemap-:page.xml', getDynamicSitemapPage);

apiRouter.get(
  '/health',
  asyncHandler(async (_req, res) =>
    sendSuccess(res, {
      data: { status: 'ok', database: databaseState(), uptime: Math.round(process.uptime()) },
      message: 'FUTURE XY API is running',
    }),
  ),
);

apiRouter.get(
  '/ready',
  asyncHandler(async (_req, res) => {
    const ready = databaseState() === 'connected';
    res.status(ready ? 200 : 503).json({
      success: ready,
      message: ready ? 'ready' : 'database not connected',
      data: { status: ready ? 'ready' : 'not_ready', database: databaseState(), uptime: Math.round(process.uptime()) },
      pagination: null,
    });
  }),
);

apiRouter.use('/auth', authRouter);
apiRouter.use('/services', serviceRouter);
apiRouter.use('/products', productRouter);
apiRouter.use('/offers', offerRouter);
apiRouter.use('/orders', orderRouter);
apiRouter.use('/contacts', contactRouter);
apiRouter.use('/newsletter', newsletterRouter);
apiRouter.use('/updates', systemUpdateRouter);

apiRouter.use('/settings', settingsRouter);
apiRouter.use('/analytics', analyticsRouter);

/* Admin-only surface — every route below requires a valid session cookie. */
export const adminRouter = Router();
adminRouter.use(requireAuth);
adminRouter.use(noStore);
adminRouter.use(rejectCrossSiteReads);
adminRouter.use(adminWriteLimiter);
adminRouter.use(auditAdminActions);

/**
 * Read actions need the `.view` permission, writes need `.manage`. Declaring
 * both here keeps every module consistent without trusting the client.
 */
const permissionFor = (view, manage) => (req, res, next) =>
  requirePermission(req.method === 'GET' || req.method === 'HEAD' ? view : manage)(req, res, next);

adminRouter.use('/security', securityRouter);
adminRouter.use(
  '/dashboard',
  requirePermission(PERMISSIONS.DASHBOARD_VIEW),
  dashboardRouter,
);
adminRouter.use('/analytics', adminAnalyticsRouter);

adminRouter.use(
  '/services',
  permissionFor(PERMISSIONS.SERVICES_VIEW, PERMISSIONS.SERVICES_MANAGE),
  adminServiceRouter,
);
adminRouter.use(
  '/products',
  permissionFor(PERMISSIONS.PRODUCTS_VIEW, PERMISSIONS.PRODUCTS_MANAGE),
  adminProductRouter,
);
adminRouter.use('/offers', requirePermission(PERMISSIONS.OFFERS_MANAGE), adminOfferRouter);
adminRouter.use(
  '/orders',
  permissionFor(PERMISSIONS.ORDERS_VIEW, PERMISSIONS.ORDERS_MANAGE),
  adminOrderRouter,
);
adminRouter.use(
  '/settings',
  permissionFor(PERMISSIONS.SETTINGS_VIEW, PERMISSIONS.SETTINGS_MANAGE),
  adminSettingsRouter,
);

adminRouter.use('/newsletter', permissionFor(PERMISSIONS.NEWSLETTER_VIEW, PERMISSIONS.NEWSLETTER_MANAGE), newsletterAdminRouter);
adminRouter.use('/updates', permissionFor(PERMISSIONS.NEWSLETTER_VIEW, PERMISSIONS.NEWSLETTER_MANAGE), systemUpdateAdminRouter);

adminRouter.get('/messages/stats', requirePermission(PERMISSIONS.MESSAGES_VIEW), contactStats);
adminRouter.get(
  '/messages/export',
  // Bulk personal-data export is a separate permission, not a side effect of
  // being allowed to read individual messages.
  requirePermission(PERMISSIONS.DATA_EXPORT),
  exportContactCsv,
);
adminRouter.get('/messages/:id', requirePermission(PERMISSIONS.MESSAGES_VIEW), getContactMessage);
adminRouter.get('/messages', requirePermission(PERMISSIONS.MESSAGES_VIEW), listMessages);
adminRouter.patch(
  '/messages/:id/status',
  requirePermission(PERMISSIONS.MESSAGES_MANAGE),
  asyncHandler(async (req, res, next) => {
    if (!CONTACT_STATUSES.includes(req.body?.status)) {
      next(ApiError.validation('Validation failed', [{ field: 'status', message: 'Unknown status' }]));
      return;
    }
    next();
  }),
  updateStatus,
);
adminRouter.patch(
  '/messages/:id',
  requirePermission(PERMISSIONS.MESSAGES_MANAGE),
  asyncHandler(async (req, res, next) => {
    if (req.body?.status && !CONTACT_STATUSES.includes(req.body.status)) {
      next(ApiError.validation('Validation failed', [{ field: 'status', message: 'Unknown status' }]));
      return;
    }
    next();
  }),
  updateStatus,
);
adminRouter.post('/messages/:id/notes', requirePermission(PERMISSIONS.MESSAGES_MANAGE), addContactNote);
adminRouter.post('/messages/:id/retry-notification', requirePermission(PERMISSIONS.MESSAGES_MANAGE), retryContactNotification);
adminRouter.delete('/messages/:id', requirePermission(PERMISSIONS.MESSAGES_MANAGE), deleteContactMessage);

adminRouter.get(
  '/audit-logs',
  requireOwner,
  asyncHandler(async (req, res) => {
    const { filter, sort, skip, limit, page } = buildListQuery(req.query, {
      allowedFilters: ['action'],
      searchFields: ['actorEmail', 'path'],
      defaultSort: { createdAt: -1 },
    });

    const [items, total] = await Promise.all([
      AuditLogModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      AuditLogModel.countDocuments(filter),
    ]);

    return sendSuccess(res, { data: items, pagination: buildPagination({ page, limit, total }) });
  }),
);
