import { Router } from 'express';
import * as controller from './systemUpdate.controller.js';

export const systemUpdateRouter = Router();

systemUpdateRouter.get('/', controller.listPublic);
systemUpdateRouter.get('/:id', controller.getOnePublic);