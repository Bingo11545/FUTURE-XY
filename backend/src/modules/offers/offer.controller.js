import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as offerService from './offer.service.js';

export const listLive = asyncHandler(async (_req, res) => {
  const items = await offerService.listLiveOffers();
  return sendSuccess(res, { data: items });
});

export const adminList = asyncHandler(async (req, res) => {
  const { items, pagination } = await offerService.listOffers(req.query, { includeHidden: true });
  return sendSuccess(res, { data: items, pagination });
});

export const create = asyncHandler(async (req, res) => {
  const offer = await offerService.createOffer(req.body);
  return sendSuccess(res, { statusCode: 201, data: offer, message: 'Offer created' });
});

export const update = asyncHandler(async (req, res) => {
  const offer = await offerService.updateOffer(req.params.id, req.body);
  return sendSuccess(res, { data: offer, message: 'Offer updated' });
});

export const remove = asyncHandler(async (req, res) => {
  await offerService.deleteOffer(req.params.id);
  return sendSuccess(res, { message: 'Offer deleted' });
});
