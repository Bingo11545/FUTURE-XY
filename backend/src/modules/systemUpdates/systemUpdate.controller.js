import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as service from './systemUpdate.service.js';

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.list(req.query, false);
  return sendSuccess(res, { data: items, pagination });
});

export const listPublic = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.list(req.query, true);
  return sendSuccess(res, { data: items, pagination });
});

export const getOnePublic = asyncHandler(async (req, res) => {
  const item = await service.getOne(req.params.id, true);
  return sendSuccess(res, { data: item });
});

export const getOne = asyncHandler(async (req, res) => {
  const item = await service.getOne(req.params.id, req.query?.public === 'true');
  return sendSuccess(res, { data: item });
});

export const create = asyncHandler(async (req, res) => {
  const payload = req.validated ?? req.body ?? {};
  const item = await service.create(payload, req.admin?.email ?? '');
  return sendSuccess(res, { statusCode: 201, data: item, message: 'Update created' });
});

export const update = asyncHandler(async (req, res) => {
  const payload = req.validated ?? req.body ?? {};
  const item = await service.update(req.params.id, payload);
  return sendSuccess(res, { data: item, message: 'Update saved' });
});

export const publish = asyncHandler(async (req, res) => {
  const item = await service.publish(req.params.id, req.admin?.email ?? '');
  return sendSuccess(res, { data: item, message: 'Update published' });
});

export const broadcast = asyncHandler(async (req, res) => {
  const result = await service.broadcast(req.params.id, req.admin?.email ?? '');
  return sendSuccess(res, { data: result, message: 'Broadcast processing complete' });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await service.remove(req.params.id);
  return sendSuccess(res, { data: result, message: 'Update deleted' });
});