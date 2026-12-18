import { Router } from 'express';
import { giftOrderSchema, orderSchema } from '@futurexy/shared/server';
import { formLimiter } from '../../middleware/rateLimiter.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { requireAuth } from '../../middleware/authMiddleware.js';
import * as controller from './order.controller.js';

export const orderRouter = Router();
orderRouter.post('/', formLimiter, validateRequest(orderSchema), controller.create);
// Gift orders share the Order collection and the admin workflow.
orderRouter.post('/gift', formLimiter, validateRequest(giftOrderSchema), controller.createGift);

export const adminOrderRouter = Router();
adminOrderRouter.use(requireAuth);

adminOrderRouter.get('/', controller.adminList);
adminOrderRouter.get('/:id', controller.adminGetOne);
adminOrderRouter.patch('/:id', controller.adminUpdate);
