import { SystemUpdateModel } from '../../models/SystemUpdate.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/ApiResponse.js';
import { buildListQuery } from '../../utils/listQuery.js';
import {
  sendSystemUpdateCampaign,
  isEmailConfigured,
} from '../../services/email.service.js';
import { SubscriberModel } from '../../models/Subscriber.js';
import { env } from '../../config/env.js';
import { generateToken, hashToken } from '../../models/Subscriber.js';

function clientOrigin() {
  return String(env.clientUrl ?? '')
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean)[0] ?? '';
}

export async function list(query = {}, publicOnly = false) {
  const baseFilter = publicOnly ? { status: 'published' } : {};
  const { filter, sort, skip, limit, page } = buildListQuery(query, {
    baseFilter,
    allowedFilters: publicOnly ? [] : ['status', 'category'],
    searchFields: ['title', 'description', 'category'],
    defaultSort: { createdAt: -1 },
  });
  const [items, total] = await Promise.all([
    SystemUpdateModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    SystemUpdateModel.countDocuments(filter),
  ]);
  return { items, pagination: buildPagination({ page, limit, total }) };
}

export async function getOne(id, publicOnly = false) {
  const filter = publicOnly ? { _id: id, status: 'published' } : { _id: id };
  const item = await SystemUpdateModel.findOne(filter).lean();
  if (!item) throw ApiError.notFound('Update not found');
  return item;
}

export async function create(payload, adminEmail = '') {
  const title = String(payload.title ?? '').trim();
  const description = String(payload.description ?? '').trim();
  const category = String(payload.category ?? 'General').trim() || 'General';
  if (!title || title.length > 180) throw ApiError.validation('Validation failed', [{ field: 'title', message: 'Title is required (max 180)' }]);
  if (!description) throw ApiError.validation('Validation failed', [{ field: 'description', message: 'Description is required' }]);
  return SystemUpdateModel.create({ title, description, category, createdBy: adminEmail });
}

export async function update(id, payload) {
  const update = {};
  if (payload.title !== undefined) update.title = String(payload.title).trim();
  if (payload.description !== undefined) update.description = String(payload.description).trim();
  if (payload.category !== undefined) update.category = String(payload.category).trim() || 'General';
  const item = await SystemUpdateModel.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  if (!item) throw ApiError.notFound('Update not found');
  return item.toObject();
}

export async function publish(id, adminEmail = '') {
  const item = await SystemUpdateModel.findById(id);
  if (!item) throw ApiError.notFound('Update not found');
  if (item.status !== 'published') {
    item.status = 'published';
    item.publishedAt = new Date();
    await item.save();
  }
  return item.toObject();
}

export async function broadcast(id, adminEmail = '') {
  const item = await SystemUpdateModel.findById(id);
  if (!item) throw ApiError.notFound('Update not found');
  if (item.status !== 'published') throw ApiError.badRequest('Publish the update before broadcasting');
  if (item.broadcastStatus === 'sent') throw ApiError.conflict('This update has already been broadcast');

  if (!isEmailConfigured()) throw ApiError.badRequest('Email is not configured');

  const subscribers = await SubscriberModel.find({ status: 'subscribed' }).select('email unsubscribeTokenHash').lean();
  const updateUrl = `${clientOrigin()}/updates/${item._id}`;
  let sent = 0;
  let failed = 0;
  const errors = [];

  for (let index = 0; index < subscribers.length; index += env.newsletter.batchSize) {
    const batch = subscribers.slice(index, index + env.newsletter.batchSize);
    await Promise.all(
      batch.map(async (subscriber) => {
        const unsubscribeToken = generateToken();
        await SubscriberModel.updateOne({ _id: subscriber._id }, { $set: { unsubscribeTokenHash: hashToken(unsubscribeToken) } });
        const unsubscribeUrl = `${clientOrigin()}/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
        try {
          await sendSystemUpdateCampaign({
            to: subscriber.email,
            title: item.title,
            content: item.description,
            updateUrl,
            unsubscribeUrl,
          });
          sent += 1;
        } catch (error) {
          failed += 1;
          errors.push({ email: subscriber.email, message: error?.message ?? 'send failed' });
        }
      }),
    );
    if (index + env.newsletter.batchSize < subscribers.length) {
      await new Promise((resolve) => setTimeout(resolve, env.newsletter.sendDelayMs));
    }
  }

  item.broadcastStatus = failed === subscribers.length && subscribers.length > 0 ? 'failed' : 'sent';
  item.broadcastError = errors.length ? String(errors[0].message).slice(0, 500) : '';
  item.broadcastSentAt = new Date();
  item.broadcastCount = sent;
  await item.save();

  return { total: subscribers.length, sent, failed, errors: errors.slice(0, 20) };
}

export async function remove(id) {
  const item = await SystemUpdateModel.findByIdAndDelete(id);
  if (!item) throw ApiError.notFound('Update not found');
  return { id: String(item._id) };
}