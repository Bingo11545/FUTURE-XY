import { Router } from 'express';
import { validateRequest } from '../../middleware/validateRequest.js';
import { campaignSchema } from './newsletter.validation.js';
import * as controller from './newsletter.controller.js';

export const newsletterAdminRouter = Router();

newsletterAdminRouter.get('/stats', controller.stats);
newsletterAdminRouter.get('/subscribers', controller.list);
newsletterAdminRouter.get('/export', controller.exportCsv);
newsletterAdminRouter.post('/subscribers/:id/unsubscribe', controller.unsubscribeOne);
newsletterAdminRouter.post('/campaigns/send', validateRequest(campaignSchema), controller.sendCampaign);