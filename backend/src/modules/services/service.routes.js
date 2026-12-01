import { Router } from 'express';
import { requireAuth, requireOwner } from '../../middleware/authMiddleware.js';
import * as controller from './service.controller.js';

export const serviceRouter = Router();
serviceRouter.get('/', controller.list);
serviceRouter.get('/categories', controller.categories);
serviceRouter.get('/:slug', controller.detail);

export const adminServiceRouter = Router();
adminServiceRouter.use(requireAuth);

adminServiceRouter.get('/', controller.adminList);
adminServiceRouter.post('/', controller.create);
adminServiceRouter.patch('/reorder', controller.reorder);
adminServiceRouter.put('/:id', controller.update);
adminServiceRouter.delete('/:id', requireOwner, controller.remove);
