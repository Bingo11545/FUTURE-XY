import { Router } from 'express';
import { requireAuth, requireOwner } from '../../middleware/authMiddleware.js';
import * as controller from './offer.controller.js';

export const offerRouter = Router();
offerRouter.get('/', controller.listLive);

export const adminOfferRouter = Router();
adminOfferRouter.use(requireAuth);

adminOfferRouter.get('/', controller.adminList);
adminOfferRouter.post('/', controller.create);
adminOfferRouter.put('/:id', controller.update);
adminOfferRouter.delete('/:id', requireOwner, controller.remove);
