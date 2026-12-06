import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';
import * as newsletterService from './newsletter.service.js';

export const subscribe = asyncHandler(async (req, res) => {
  const payload = req.validated ?? req.body ?? {};
  const result = await newsletterService.subscribe(payload.email, {
    ip: req.ip,
    userAgent: req.get('user-agent') ?? '',
    source: 'website',
  });
  return sendSuccess(res, { statusCode: 202, data: null, message: result.message });
});

export const verify = asyncHandler(async (req, res) => {
  const result = await newsletterService.verify(req.query?.token);
  return sendSuccess(res, { data: null, message: result.message });
});

export const unsubscribe = asyncHandler(async (req, res) => {
  const payload = req.validated ?? req.body ?? {};
  const value = payload.token || payload.email || req.query?.token || req.query?.email;
  const result = await newsletterService.unsubscribe(value);
  return sendSuccess(res, { data: null, message: result.message });
});

export const stats = asyncHandler(async (_req, res) => {
  const data = await newsletterService.getStats();
  return sendSuccess(res, { data });
});

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await newsletterService.listSubscribers(req.query);
  return sendSuccess(res, { data: items, pagination });
});

export const exportCsv = asyncHandler(async (_req, res) => {
  const csv = await newsletterService.exportVerifiedCsv();
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="verified-subscribers.csv"');
  res.status(200).send(csv);
});

export const unsubscribeOne = asyncHandler(async (req, res) => {
  const subscriber = await newsletterService.unsubscribeOne(req.params.id);
  return sendSuccess(res, { data: subscriber, message: 'Subscriber unsubscribed' });
});

export const sendCampaign = asyncHandler(async (req, res) => {
  const payload = req.validated ?? req.body ?? {};
  const result = await newsletterService.sendCampaign({
    subject: payload.subject,
    content: payload.content,
    adminEmail: req.admin?.email ?? 'unknown',
  });
  return sendSuccess(res, { data: result, message: 'Campaign processing complete' });
});