import { Router } from 'express';
import { newsletterLimiter } from '../../middleware/rateLimiter.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { subscribeSchema, unsubscribeSchema } from './newsletter.validation.js';
import * as controller from './newsletter.controller.js';

export const newsletterRouter = Router();

newsletterRouter.post('/subscribe', newsletterLimiter, validateRequest(subscribeSchema), controller.subscribe);
newsletterRouter.get('/verify', newsletterLimiter, controller.verify);
newsletterRouter.post('/unsubscribe', newsletterLimiter, validateRequest(unsubscribeSchema), controller.unsubscribe);