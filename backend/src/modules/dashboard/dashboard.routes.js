import { Router } from 'express';
import { overview } from './dashboard.controller.js';

export const dashboardRouter = Router();

dashboardRouter.get('/', overview);
