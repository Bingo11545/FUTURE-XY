import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as orderService from './order.service.js';

export const create = asyncHandler(async (req, res) => {
  const order = await orderService.createOrder(req.body);

  console.info(`[order] ${order.reference} ${order.productName} (${order.packageLabel})`);

  return sendSuccess(res, {
    statusCode: 201,
    data: { reference: order.reference, productName: order.productName, packageLabel: order.packageLabel, price: order.price },
    message:
      'Order request saved as pending. Send it on Telegram to confirm details with FUTURE XY.',
  });
});

export const createGift = asyncHandler(async (req, res) => {
  const order = await orderService.createGiftOrder(req.body);

  console.info(`[gift-order] ${order.reference} ${order.productName} (${order.packageLabel})`);

  return sendSuccess(res, {
    statusCode: 201,
    data: {
      reference: order.reference,
      productName: order.productName,
      packageLabel: order.packageLabel,
      price: order.price,
    },
    message:
      'Gift request saved as pending. Send the details on WhatsApp or Telegram to confirm with FUTURE XY.',
  });
});

export const adminList = asyncHandler(async (req, res) => {
  const { items, pagination } = await orderService.listOrders(req.query);
  return sendSuccess(res, { data: items, pagination });
});

export const adminGetOne = asyncHandler(async (req, res) => {
  const order = await orderService.getOrder(req.params.id);
  return sendSuccess(res, { data: order });
});

export const adminUpdate = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrder(req.params.id, req.body, req.admin?.id);
  return sendSuccess(res, { data: order, message: 'Order updated' });
});
