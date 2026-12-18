import {
  GIFT_PHOTO_MAX_BYTES,
  GIFT_PHOTO_MAX_CHARS,
  GIFT_PHOTO_PATTERN,
  ORDER_STATUSES,
  findGiftPackage,
  findGiftService,
} from '@futurexy/shared/server';
import { OrderModel } from '../../models/Order.js';
import { ProductModel } from '../../models/Product.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/ApiResponse.js';
import { buildListQuery } from '../../utils/listQuery.js';
import { pickFields } from '../../utils/pickFields.js';

function buildReference() {
  const stamp = Date.now().toString(36).toUpperCase();
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `FXY-${stamp}-${suffix}`;
}

/**
 * Creates a pending order from a product + package. Prices come from the
 * database, never from the request body.
 */
export async function createOrder(payload = {}) {
  const product = await ProductModel.findOne({ slug: payload.productSlug, status: 'published' });
  if (!product) throw ApiError.notFound('This product is not available');

  const activePackages = (product.packages ?? []).filter((item) => item.isActive);
  const selected = activePackages.find((item) => item.label === payload.packageLabel);
  if (!selected) {
    throw ApiError.validation('Validation failed', [
      { field: 'packageLabel', message: 'Choose one of the available packages' },
    ]);
  }

  const order = await OrderModel.create({
    reference: buildReference(),
    customerName: payload.customerName,
    telegram: payload.telegram,
    phone: payload.phone ?? '',
    email: payload.email ?? '',
    product: product._id,
    productName: product.name,
    packageLabel: selected.label,
    price: selected.price ?? product.priceFrom ?? null,
    currency: product.currency ?? 'ETB',
    customerNote: payload.note ?? '',
    status: 'pending',
  });

  return order;
}

/**
 * Accepts only a small base64 JPEG/PNG/WebP data URL. Nothing is written to
 * disk, so a crafted file name or path can never escape a folder.
 */
function normalizePhoto(raw) {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) return '';

  if (value.length > GIFT_PHOTO_MAX_CHARS || !GIFT_PHOTO_PATTERN.test(value)) {
    throw ApiError.validation('Validation failed', [
      { field: 'photoDataUrl', message: 'Upload a JPG, PNG or WebP image under 100 KB' },
    ]);
  }

  const base64 = value.slice(value.indexOf(',') + 1);
  const bytes = Buffer.from(base64, 'base64').length;
  if (bytes === 0 || bytes > GIFT_PHOTO_MAX_BYTES) {
    throw ApiError.validation('Validation failed', [
      { field: 'photoDataUrl', message: 'Upload a JPG, PNG or WebP image under 100 KB' },
    ]);
  }

  return value;
}

/**
 * Creates a pending gift order in the same collection as product orders, so
 * the existing dashboard, filters and status workflow keep working unchanged.
 * The price always comes from the shared gift catalog.
 */
export async function createGiftOrder(payload = {}) {
  const service = findGiftService(payload.giftSlug);
  if (!service) {
    throw ApiError.validation('Validation failed', [
      { field: 'giftSlug', message: 'Choose an available gift service' },
    ]);
  }

  const selected = findGiftPackage(service.slug, payload.packageLabel);
  if (!selected) {
    throw ApiError.validation('Validation failed', [
      { field: 'packageLabel', message: 'Choose one of the available packages' },
    ]);
  }

  const photoDataUrl = normalizePhoto(payload.photoDataUrl);
  const message = String(payload.message ?? '').trim();
  const instructions = String(payload.instructions ?? '').trim();

  const order = await OrderModel.create({
    reference: buildReference(),
    kind: 'gift',
    customerName: payload.customerName,
    telegram: payload.telegram ?? '',
    phone: payload.phone,
    email: payload.email ?? '',
    productName: service.title,
    packageLabel: selected.label,
    price: selected.price,
    currency: 'ETB',
    customerNote: instructions,
    recipientName: payload.recipientName,
    giftDetails: {
      demoSlug: service.demoSlug,
      theme: payload.theme ?? '',
      colors: payload.colors ?? '',
      musicPreference: payload.musicPreference ?? '',
      message,
      instructions,
      photoDataUrl,
    },
    status: 'pending',
    source: 'digital-gifts',
  });

  return order;
}

export async function listOrders(query = {}) {
  const { filter, sort, skip, limit, page } = buildListQuery(query, {
    allowedFilters: ['status'],
    searchFields: ['customerName', 'telegram', 'phone', 'productName', 'recipientName', 'reference'],
    defaultSort: { createdAt: -1 },
  });

  const [items, total] = await Promise.all([
    OrderModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    OrderModel.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination({ page, limit, total }) };
}

/** Admin detail read: the customer photo is excluded from list queries. */
export async function getOrder(id) {
  const order = await OrderModel.findById(id).select('+giftDetails.photoDataUrl').lean();
  if (!order) throw ApiError.notFound('Order not found');
  return order;
}

export async function updateOrder(id, payload = {}, adminId) {
  // Only workflow fields are editable: price, reference, product and totals are
  // fixed once the order exists.
  const data = pickFields(payload, ['status', 'adminNotes']);

  if (data.status && !ORDER_STATUSES.includes(data.status)) {
    throw ApiError.validation('Validation failed', [{ field: 'status', message: 'Unknown order status' }]);
  }

  if (data.adminNotes !== undefined && typeof data.adminNotes !== 'string') {
    throw ApiError.validation('Validation failed', [
      { field: 'adminNotes', message: 'Notes must be text' },
    ]);
  }

  const order = await OrderModel.findByIdAndUpdate(
    id,
    { ...data, handledBy: adminId ?? null },
    { new: true, runValidators: true },
  ).lean();

  if (!order) throw ApiError.notFound('Order not found');
  return order;
}

export async function countByStatus() {
  const rows = await OrderModel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  return rows.reduce((acc, row) => ({ ...acc, [row._id]: row.count }), {});
}
