import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as serviceService from './service.service.js';

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await serviceService.listPublicServices(req.query);
  return sendSuccess(res, { data: items, pagination, message: 'Services retrieved' });
});

export const detail = asyncHandler(async (req, res) => {
  const service = await serviceService.getPublicService(req.params.slug);
  return sendSuccess(res, { data: service });
});

export const categories = asyncHandler(async (_req, res) => {
  const items = await serviceService.listCategories();
  return sendSuccess(res, { data: items });
});

/* Admin ------------------------------------------------------------- */

export const adminList = asyncHandler(async (req, res) => {
  const { items, pagination } = await serviceService.listAllServices(req.query);
  return sendSuccess(res, { data: items, pagination });
});

export const create = asyncHandler(async (req, res) => {
  const service = await serviceService.createService(req.body);
  return sendSuccess(res, { statusCode: 201, data: service, message: 'Service created' });
});

export const update = asyncHandler(async (req, res) => {
  const service = await serviceService.updateService(req.params.id, req.body);
  return sendSuccess(res, { data: service, message: 'Service updated' });
});

export const remove = asyncHandler(async (req, res) => {
  await serviceService.deleteService(req.params.id);
  return sendSuccess(res, { message: 'Service deleted' });
});

export const reorder = asyncHandler(async (req, res) => {
  const { items } = await serviceService.reorderServices(req.body?.ids ?? []);
  return sendSuccess(res, { data: items, message: 'Order saved' });
});
