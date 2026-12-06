import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as contactService from './contact.service.js';

export const create = asyncHandler(async (req, res) => {
  const message = await contactService.createMessage(req.validated ?? req.body, {
    ip: req.ip,
    userAgent: req.get('user-agent') ?? '',
  });

  console.info(`[contact] new message ${message._id} (${message.referenceId})`);

  return sendSuccess(res, {
    statusCode: 201,
    data: { id: String(message._id), referenceId: message.referenceId },
    message: 'Thank you for contacting FUTURE XY. Your message has been received. Our team will review your request and get back to you.',
  });
});

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await contactService.listMessages(req.query);
  return sendSuccess(res, { data: items, pagination });
});

export const getOne = asyncHandler(async (req, res) => {
  const message = await contactService.getMessage(req.params.id);
  return sendSuccess(res, { data: message });
});

export const stats = asyncHandler(async (_req, res) => {
  const data = await contactService.countByStatus();
  return sendSuccess(res, { data });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const message = await contactService.updateMessageStatus(req.params.id, req.body.status);
  return sendSuccess(res, { data: message, message: 'Message updated' });
});

export const addNote = asyncHandler(async (req, res) => {
  const message = await contactService.addNote(req.params.id, req.body.note ?? req.body.adminNotes ?? '');
  return sendSuccess(res, { data: message, message: 'Note saved' });
});

export const retry = asyncHandler(async (req, res) => {
  const message = await contactService.retryNotification(req.params.id);
  return sendSuccess(res, { data: message, message: 'Notification retry processed' });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await contactService.deleteMessage(req.params.id);
  return sendSuccess(res, { data: result, message: 'Message deleted' });
});

export const exportCsv = asyncHandler(async (req, res) => {
  const csv = await contactService.exportCsv(req.query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="contact-inquiries.csv"');
  res.status(200).send(csv);
});