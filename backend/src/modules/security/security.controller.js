import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import { clientIp } from '../../utils/ipAddress.js';
import * as securityService from './security.service.js';

export const overview = asyncHandler(async (_req, res) => {
  const data = await securityService.getOverview();
  return sendSuccess(res, { data });
});

export const listEvents = asyncHandler(async (req, res) => {
  const { items, pagination } = await securityService.listEvents(req.query);
  return sendSuccess(res, { data: items, pagination, message: 'Security events loaded' });
});

export const getEvent = asyncHandler(async (req, res) => {
  const data = await securityService.getEvent(req.params.id);
  return sendSuccess(res, { data });
});

export const handleEvent = asyncHandler(async (req, res) => {
  const data = await securityService.handleEvent(req.params.id, { note: req.body?.note }, req.admin);
  return sendSuccess(res, { data, message: 'Event acknowledged' });
});

export const listRules = asyncHandler(async (req, res) => {
  const { items, pagination } = await securityService.listRules(req.query);
  return sendSuccess(res, { data: items, pagination, message: 'IP rules loaded' });
});

export const createBlock = asyncHandler(async (req, res) => {
  const data = await securityService.addBlock(req.body ?? {}, req.admin, req);
  return sendSuccess(res, { data, statusCode: 201, message: 'Address blocked' });
});

export const createTrusted = asyncHandler(async (req, res) => {
  const data = await securityService.addTrusted(req.body ?? {}, req.admin, req);
  return sendSuccess(res, { data, statusCode: 201, message: 'Address trusted' });
});

export const editBlock = asyncHandler(async (req, res) => {
  const data = await securityService.editRule(req.params.id, req.body ?? {}, req.admin, req);
  return sendSuccess(res, { data, message: 'Entry updated' });
});

export const unblock = asyncHandler(async (req, res) => {
  const reason = String(req.query.reason ?? req.body?.reason ?? '');
  const data = await securityService.unblock(req.params.id, req.admin, req, reason);
  return sendSuccess(res, { data, message: 'Address unblocked' });
});

export const ipDetail = asyncHandler(async (req, res) => {
  const data = await securityService.getIpDetail(req.params.ip);
  return sendSuccess(res, { data });
});

export const sessions = asyncHandler(async (req, res) => {
  const canSeeAll = ['owner', 'admin'].includes(req.admin.role);
  const all = canSeeAll && req.query.all === 'true';
  const items = await securityService.listSessions(req.admin, { all });
  const data = items.map((item) => ({ ...item, current: item.sessionId === req.sessionId }));
  return sendSuccess(res, { data });
});

export const revokeSession = asyncHandler(async (req, res) => {
  const data = await securityService.revokeSessionRecord(
    req.params.id,
    req.admin,
    req,
    req.sessionId,
  );
  return sendSuccess(res, { data, message: 'Session revoked' });
});

export const revokeOtherSessions = asyncHandler(async (req, res) => {
  const data = await securityService.revokeOtherSessions(req.admin, req, req.sessionId);
  return sendSuccess(res, { data, message: 'Other sessions revoked' });
});

export const getSettings = asyncHandler(async (_req, res) => {
  const data = await securityService.getSettings();
  return sendSuccess(res, { data });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const data = await securityService.saveSettings(req.body ?? {}, req.admin, req);
  return sendSuccess(res, { data, message: 'Security settings saved' });
});

export const verifyAudit = asyncHandler(async (req, res) => {
  const data = await securityService.verifyAuditChain(req.query.limit);
  return sendSuccess(res, { data });
});

/** Used by the analytics visitor modal to offer a block action. */
export const blockFromVisitor = asyncHandler(async (req, res) => {
  const payload = {
    value: req.body?.ip,
    reason: req.body?.reason ?? 'Blocked from visitor analytics',
    note: req.body?.note,
    duration: req.body?.duration ?? '24h',
    confirmSelfBlock: req.body?.confirmSelfBlock === true,
  };
  const data = await securityService.addBlock(payload, req.admin, {
    ...req,
    ip: req.ip ?? clientIp(req),
  });
  return sendSuccess(res, { data, statusCode: 201, message: 'Address blocked' });
});
