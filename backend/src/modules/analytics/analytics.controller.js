import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as analyticsService from './analytics.service.js';

export const publicConfig = asyncHandler(async (_req, res) => {
  const data = await analyticsService.getPublicConfig();
  return sendSuccess(res, { data });
});

export const track = asyncHandler(async (req, res) => {
  const data = await analyticsService.track({ req, payload: req.body ?? {} });
  return sendSuccess(res, { data, statusCode: 202, message: 'Recorded' });
});

export const overview = asyncHandler(async (req, res) => {
  const data = await analyticsService.getOverview(req.query);
  return sendSuccess(res, { data });
});

export const listVisitors = asyncHandler(async (req, res) => {
  const data = await analyticsService.listVisitors(req.query);
  return sendSuccess(res, { data: data.items, pagination: data.pagination, message: 'Visitors loaded' });
});

export const getVisitor = asyncHandler(async (req, res) => {
  const data = await analyticsService.getVisitor(req.params.id);
  return sendSuccess(res, { data });
});

export const pages = asyncHandler(async (req, res) => {
  const data = await analyticsService.getPages(req.query);
  return sendSuccess(res, { data });
});

export const sources = asyncHandler(async (req, res) => {
  const data = await analyticsService.getSources(req.query);
  return sendSuccess(res, { data });
});

export const getSettings = asyncHandler(async (_req, res) => {
  const data = await analyticsService.getAdminSettings();
  return sendSuccess(res, { data });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const data = await analyticsService.updateSettings(req.body ?? {}, req.admin);
  return sendSuccess(res, { data, message: 'Analytics settings saved' });
});

export const removeData = asyncHandler(async (req, res) => {
  const data = await analyticsService.deleteData({ scope: req.query.scope }, req.admin);
  return sendSuccess(res, { data, message: 'Analytics data deleted' });
});

export const exportCsv = asyncHandler(async (req, res) => {
  const { csv, filename } = await analyticsService.exportVisitors(req.query, req.admin);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(csv);
});
