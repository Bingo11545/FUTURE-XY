import { Router } from 'express';
import { requireAuth, requireOwner } from '../../middleware/authMiddleware.js';
import * as controller from './product.controller.js';

export const productRouter = Router();

productRouter.get('/', controller.list);
productRouter.get('/featured', controller.featured);
productRouter.get('/:slug', controller.detail);

export const adminProductRouter = Router();
adminProductRouter.use(requireAuth);

adminProductRouter.get('/', controller.adminList);
adminProductRouter.get('/:slug', controller.adminDetail);
adminProductRouter.post('/', controller.create);
adminProductRouter.put('/:id', controller.update);
adminProductRouter.delete('/:id', requireOwner, controller.remove);
