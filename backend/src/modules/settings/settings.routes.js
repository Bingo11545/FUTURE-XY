import { Router } from 'express';
import { requireAuth, requireOwner } from '../../middleware/authMiddleware.js';
import { adminGet, adminUpdate, publicSettings } from './settings.controller.js';

export const settingsRouter = Router();
settingsRouter.get('/public', publicSettings);

export const adminSettingsRouter = Router();
adminSettingsRouter.use(requireAuth);
adminSettingsRouter.get('/', adminGet);
adminSettingsRouter.put('/', requireOwner, adminUpdate);
