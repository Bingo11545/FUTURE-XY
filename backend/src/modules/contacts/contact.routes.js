import { Router } from 'express';
import { contactSchema } from '@futurexy/shared/server';
import { formLimiter } from '../../middleware/rateLimiter.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { create } from './contact.controller.js';

export const contactRouter = Router();

contactRouter.post('/', formLimiter, validateRequest(contactSchema), create);
