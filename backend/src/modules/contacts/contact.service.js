import crypto from 'node:crypto';
import { ContactMessageModel } from '../../models/ContactMessage.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/ApiResponse.js';
import { buildListQuery } from '../../utils/listQuery.js';
import {
  sendContactNotification,
  sendContactConfirmation,
  isEmailConfigured,
} from '../../services/email.service.js';
import { env } from '../../config/env.js';

function normalizeText(value, max = 4000) {
  return String(value ?? '').trim().slice(0, max);
}

function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

function generateReferenceId() {
  const now = new Date();
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `FXY-${date}-${suffix}`;
}

function assertNotSpam(payload) {
  if (payload.website && String(payload.website).trim() !== '') {
    throw ApiError.badRequest('Submission rejected');
  }
}

export async function createMessage(payload, meta = {}) {
  assertNotSpam(payload);

  const message = await ContactMessageModel.create({
    referenceId: generateReferenceId(),
    name: normalizeText(payload.name, 80),
    email: normalizeEmail(payload.email),
    phone: normalizeText(payload.phone, 40),
    subject: normalizeText(payload.subject, 140),
    service: normalizeText(payload.service, 120),
    message: normalizeText(payload.message, 4000),
    meta,
    notificationStatus: 'pending',
    confirmationStatus: 'pending',
  });

  // Send emails without blocking the saved inquiry. Failures are recorded, not thrown.
  try {
    if (env.email.adminNotification || isEmailConfigured()) {
      await sendContactNotification(message);
      message.notificationStatus = 'sent';
      message.notificationAttemptedAt = new Date();
      message.notificationError = '';
    } else {
      message.notificationStatus = 'pending';
    }
  } catch (error) {
    message.notificationStatus = 'failed';
    message.notificationAttemptedAt = new Date();
    message.notificationError = String(error?.message ?? 'send failed').slice(0, 500);
  }

  try {
    await sendContactConfirmation(message);
    message.confirmationStatus = 'sent';
    message.confirmationError = '';
  } catch (error) {
    message.confirmationStatus = 'failed';
    message.confirmationError = String(error?.message ?? 'send failed').slice(0, 500);
  }

  await message.save();
  return message;
}

export async function listMessages(query = {}) {
  const allowedFilters = ['status', 'service'];
  const baseFilter = {};
  // Date filtering.
  if (query.from || query.to) {
    const range = {};
    if (query.from) range.$gte = new Date(query.from);
    if (query.to) range.$lte = new Date(query.to);
    baseFilter.createdAt = range;
  }

  const { filter, sort, skip, limit, page } = buildListQuery(query, {
    baseFilter,
    allowedFilters,
    searchFields: ['name', 'email', 'referenceId', 'subject', 'message'],
    defaultSort: { createdAt: -1 },
  });

  const [items, total] = await Promise.all([
    ContactMessageModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    ContactMessageModel.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination({ page, limit, total }) };
}

export async function getMessage(id) {
  const message = await ContactMessageModel.findById(id).lean();
  if (!message) throw ApiError.notFound('Message not found');
  return message;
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

export async function addNote(id, note) {
  const message = await ContactMessageModel.findByIdAndUpdate(
    id,
    { adminNotes: normalizeText(note, 4000) },
    { new: true, runValidators: true },
  ).lean();
  if (!message) throw ApiError.notFound('Message not found');
  return message;
}

export async function retryNotification(id) {
  const message = await ContactMessageModel.findById(id);
  if (!message) throw ApiError.notFound('Message not found');

  try {
    await sendContactNotification(message);
    message.notificationStatus = 'sent';
    message.notificationError = '';
  } catch (error) {
    message.notificationStatus = 'failed';
    message.notificationError = String(error?.message ?? 'send failed').slice(0, 500);
  }
  message.notificationAttemptedAt = new Date();
  await message.save();
  return message.toObject();
}

export async function deleteMessage(id) {
  const message = await ContactMessageModel.findByIdAndDelete(id);
  if (!message) throw ApiError.notFound('Message not found');
  return { id: String(message._id) };
}

export async function exportCsv(query = {}) {
  const { filter } = buildListQuery(query, {
    allowedFilters: ['status', 'service'],
    searchFields: ['name', 'email', 'referenceId'],
    defaultSort: { createdAt: -1 },
  });
  const messages = await ContactMessageModel.find(filter).sort({ createdAt: -1 }).lean();
  const lines = ['referenceId,name,email,phone,service,subject,status,createdAt'];
  const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  for (const m of messages) {
    lines.push(
      [
        escape(m.referenceId),
        escape(m.name),
        escape(m.email),
        escape(m.phone),
        escape(m.service),
        escape(m.subject),
        escape(m.status),
        escape(m.createdAt?.toISOString() ?? ''),
      ].join(','),
    );
  }
  return lines.join('\n');
}

export async function countByStatus() {
  const rows = await ContactMessageModel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const result = { total: 0 };
  for (const row of rows) {
    result[row._id] = row.count;
    result.total += row.count;
  }
  return result;
}

export async function countByService() {
  return ContactMessageModel.aggregate([{ $group: { _id: '$service', count: { $sum: 1 } } }]);
}