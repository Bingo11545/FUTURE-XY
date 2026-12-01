import { ServiceModel } from '../../models/Service.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/ApiResponse.js';
import { buildListQuery } from '../../utils/listQuery.js';
import { uniqueSlug } from '../../utils/uniqueSlug.js';
import { cleanStringList, pickFields } from '../../utils/pickFields.js';

const PUBLIC_FILTER = { status: 'published' };

const SERVICE_FIELDS = [
  'title',
  'slug',
  'summary',
  'content',
  'icon',
  'category',
  'features',
  'benefits',
  'startingPrice',
  'currency',
  'seoTitle',
  'seoDescription',
  'status',
  'order',
];

/** Never spreads the raw body: only fields the endpoint manages reach Mongoose. */
function normalizeService(payload = {}) {
  const data = pickFields(payload, SERVICE_FIELDS);
  if (Array.isArray(payload.features)) data.features = cleanStringList(payload.features);
  if (Array.isArray(payload.benefits)) data.benefits = cleanStringList(payload.benefits);
  return data;
}

export async function listPublicServices(query = {}) {
  const { filter, sort, skip, limit, page } = buildListQuery(query, {
    baseFilter: PUBLIC_FILTER,
    allowedFilters: ['category'],
    searchFields: ['title', 'summary', 'content'],
    defaultSort: { order: 1, title: 1 },
  });

  const [items, total] = await Promise.all([
    ServiceModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    ServiceModel.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination({ page, limit, total }) };
}

export async function getPublicService(slug) {
  const service = await ServiceModel.findOne({ slug, status: 'published' }).lean();
  if (!service) throw ApiError.notFound('Service not found');
  return service;
}

export async function listCategories() {
  const categories = await ServiceModel.distinct('category', { status: 'published' });
  return categories.sort();
}

/* Admin ------------------------------------------------------------- */

export async function listAllServices(query = {}) {
  const { filter, sort, skip, limit, page } = buildListQuery(query, {
    allowedFilters: ['category', 'status'],
    searchFields: ['title', 'summary'],
    defaultSort: { order: 1, title: 1 },
  });

  const [items, total] = await Promise.all([
    ServiceModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    ServiceModel.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination({ page, limit, total }) };
}

export async function createService(payload = {}) {
  const data = normalizeService(payload);

  if (!data.title || !data.summary) {
    throw ApiError.validation('Validation failed', [
      { field: 'title', message: 'Title and summary are required' },
    ]);
  }

  const slug = await uniqueSlug(ServiceModel, data.slug || data.title);
  return ServiceModel.create({ ...data, slug });
}

export async function updateService(id, payload = {}) {
  const service = await ServiceModel.findById(id);
  if (!service) throw ApiError.notFound('Service not found');

  const data = normalizeService(payload);

  if (data.slug && data.slug !== service.slug) {
    data.slug = await uniqueSlug(ServiceModel, data.slug, service._id);
  }

  Object.assign(service, data);
  await service.save();
  return service;
}

export async function deleteService(id) {
  const service = await ServiceModel.findByIdAndDelete(id);
  if (!service) throw ApiError.notFound('Service not found');
  return service;
}

/** Accepts an ordered array of ids and writes the new order field. */
export async function reorderServices(ids = []) {
  const cleanIds = (Array.isArray(ids) ? ids : [])
    .filter((id) => typeof id === 'string' && /^[a-f\d]{24}$/i.test(id))
    .slice(0, 200);

  await Promise.all(
    cleanIds.map((id, index) => ServiceModel.findByIdAndUpdate(id, { order: index + 1 })),
  );
  return listAllServices({ limit: 48 });
}
