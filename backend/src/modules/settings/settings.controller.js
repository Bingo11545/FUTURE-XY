import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as settingsService from './settings.service.js';

export const publicSettings = asyncHandler(async (_req, res) => {
  const data = await settingsService.getPublicSettings();
  return sendSuccess(res, { data });
});

export const adminGet = asyncHandler(async (_req, res) => {
  const data = await settingsService.getAdminSettings();
  return sendSuccess(res, { data });
});

export const adminUpdate = asyncHandler(async (req, res) => {
  const data = await settingsService.updateSettings(req.body);
  return sendSuccess(res, { data, message: 'Settings saved' });
});
