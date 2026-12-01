import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as productService from './product.service.js';

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await productService.listProducts(req.query);
  return sendSuccess(res, { data: items, pagination, message: 'Products retrieved' });
});

export const featured = asyncHandler(async (_req, res) => {
  const items = await productService.listFeatured(4);
  return sendSuccess(res, { data: items });
});

export const detail = asyncHandler(async (req, res) => {
  const product = await productService.getProduct(req.params.slug);
  return sendSuccess(res, { data: product });
});

/* Admin ------------------------------------------------------------- */

export const adminList = asyncHandler(async (req, res) => {
  const { items, pagination } = await productService.listProducts(req.query, { includeUnpublished: true });
  return sendSuccess(res, { data: items, pagination });
});

export const adminDetail = asyncHandler(async (req, res) => {
  const product = await productService.getProduct(req.params.slug, { includeUnpublished: true });
  return sendSuccess(res, { data: product });
});

export const create = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.body);
  return sendSuccess(res, { statusCode: 201, data: product, message: 'Product created' });
});

export const update = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(req.params.id, req.body);
  return sendSuccess(res, { data: product, message: 'Product updated' });
});

export const remove = asyncHandler(async (req, res) => {
  await productService.deleteProduct(req.params.id);
  return sendSuccess(res, { message: 'Product deleted' });
});
