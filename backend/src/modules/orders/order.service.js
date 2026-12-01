import { ORDER_STATUSES } from '@futurexy/shared/server';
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

export async function listOrders(query = {}) {
  const { filter, sort, skip, limit, page } = buildListQuery(query, {
    allowedFilters: ['status'],
    searchFields: ['customerName', 'telegram', 'phone', 'productName', 'reference'],
    defaultSort: { createdAt: -1 },
  });

  const [items, total] = await Promise.all([
    OrderModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    OrderModel.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination({ page, limit, total }) };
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
