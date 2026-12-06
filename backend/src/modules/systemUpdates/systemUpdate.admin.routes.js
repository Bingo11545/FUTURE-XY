import { Router } from 'express';
import { validateRequest } from '../../middleware/validateRequest.js';
import * as controller from './systemUpdate.controller.js';

export const systemUpdateAdminRouter = Router();

systemUpdateAdminRouter.get('/', controller.list);
systemUpdateAdminRouter.get('/:id', controller.getOne);
systemUpdateAdminRouter.post('/', controller.create);
systemUpdateAdminRouter.patch('/:id', controller.update);
systemUpdateAdminRouter.post('/:id/publish', controller.publish);
systemUpdateAdminRouter.post('/:id/broadcast', controller.broadcast);
systemUpdateAdminRouter.delete('/:id', controller.remove);