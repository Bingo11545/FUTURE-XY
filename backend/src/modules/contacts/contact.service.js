import { ContactMessageModel } from '../../models/ContactMessage.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/ApiResponse.js';
import { buildListQuery } from '../../utils/listQuery.js';
import { safeSend, contactNotificationEmail } from '../../services/email.service.js';
import { env } from '../../config/env.js';

/** Honeypot field: real visitors never fill the hidden input. */
function assertNotSpam(payload) {
  if (payload.website && String(payload.website).trim() !== '') {
    throw ApiError.badRequest('Submission rejected');
  }
}

export async function createMessage(payload, meta = {}) {
  assertNotSpam(payload);

  const message = await ContactMessageModel.create({
    name: payload.name,
    email: payload.email,
    phone: payload.phone ?? '',
    subject: payload.subject,
    service: payload.service ?? '',
    message: payload.message,
    meta,
  });

  if (env.email.adminNotification) {
    safeSend(contactNotificationEmail(message), env.email.adminNotification).catch(() => {});
  }

  return message;
}

export async function listMessages(query = {}) {
  const { filter, sort, skip, limit, page } = buildListQuery(query, {
    allowedFilters: ['status'],
    searchFields: ['name', 'email', 'subject', 'message'],
    defaultSort: { createdAt: -1 },
  });

  const [items, total] = await Promise.all([
    ContactMessageModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    ContactMessageModel.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination({ page, limit, total }) };
}

export async function updateMessageStatus(id, status) {
  const message = await ContactMessageModel.findByIdAndUpdate(
    id,
    { status },
    { new: true, runValidators: true },
  ).lean();

  if (!message) throw ApiError.notFound('Message not found');
  return message;
}

export async function countByStatus() {
  const rows = await ContactMessageModel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  return rows.reduce((acc, row) => ({ ...acc, [row._id]: row.count }), {});
}
