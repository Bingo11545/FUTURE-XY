import { Router } from 'express';
import { validateRequest } from '../../middleware/validateRequest.js';
import { requirePermission } from '../../middleware/authMiddleware.js';
import { PERMISSIONS } from '../../security/permissions.js';
import { campaignSchema } from './newsletter.validation.js';
import * as controller from './newsletter.controller.js';

export const newsletterAdminRouter = Router();

newsletterAdminRouter.get('/stats', controller.stats);
newsletterAdminRouter.get('/subscribers', controller.list);
// Subscriber lists are bulk personal data: exporting them needs data.export.
newsletterAdminRouter.get('/export', requirePermission(PERMISSIONS.DATA_EXPORT), controller.exportCsv);
newsletterAdminRouter.post('/subscribers/:id/unsubscribe', controller.unsubscribeOne);
newsletterAdminRouter.post('/campaigns/send', validateRequest(campaignSchema), controller.sendCampaign);