import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as dashboardService from './dashboard.service.js';

export const overview = asyncHandler(async (_req, res) => {
  const data = await dashboardService.getOverview();
  return sendSuccess(res, { data });
});
