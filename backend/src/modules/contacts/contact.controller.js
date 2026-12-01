import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as contactService from './contact.service.js';

export const create = asyncHandler(async (req, res) => {
  const message = await contactService.createMessage(req.validated ?? req.body, {
    ip: req.ip,
    userAgent: req.get('user-agent') ?? '',
  });

  // Log the id only: the sender's address is PII and does not belong in logs.
  console.info(`[contact] new message ${message._id}`);

  return sendSuccess(res, {
    statusCode: 201,
    data: { id: String(message._id) },
    message: 'Thanks — your message has been received. We reply within one business day.',
  });
});

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await contactService.listMessages(req.query);
  return sendSuccess(res, { data: items, pagination });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const message = await contactService.updateMessageStatus(req.params.id, req.body.status);
  return sendSuccess(res, { data: message, message: 'Message updated' });
});
