import { ProductModel } from '../../models/Product.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/ApiResponse.js';
import { buildListQuery } from '../../utils/listQuery.js';
import { uniqueSlug } from '../../utils/uniqueSlug.js';
import { cleanStringList, pickFields } from '../../utils/pickFields.js';

const PUBLIC_FILTER = { status: 'published' };

const PRODUCT_FIELDS = [
  'name',
  'slug',
  'category',
  'icon',
  'shortDescription',
  'description',
  'highlight',
  'image',
  'features',
  'benefits',
  'priceFrom',
  'currency',
  'packages',
  'availability',
  'deliveryInfo',
  'terms',
  'featured',
  'status',
  'order',
  'seoTitle',
  'seoDescription',
];

const cleanPackages = (packages = []) =>
  packages
    .filter((item) => String(item?.label ?? '').trim() !== '')
    .slice(0, 12)
    .map((item) => ({
      label: String(item.label).trim().slice(0, 120),
      price: item.price === '' || item.price === null || item.price === undefined ? null : Number(item.price),
      duration: item.duration ?? '',
      description: item.description ?? '',
      isDefault: Boolean(item.isDefault),
      isActive: item.isActive !== false,
    }));

function normalizeProduct(payload = {}) {
  const data = pickFields(payload, PRODUCT_FIELDS);
  if (Array.isArray(payload.packages)) data.packages = cleanPackages(payload.packages);
  if (Array.isArray(payload.features)) data.features = cleanStringList(payload.features);
  if (Array.isArray(payload.benefits)) data.benefits = cleanStringList(payload.benefits);
  return data;
}

export async function listProducts(query = {}, { includeUnpublished = false } = {}) {
  const { filter, sort, skip, limit, page } = buildListQuery(query, {
    baseFilter: includeUnpublished ? {} : PUBLIC_FILTER,
    allowedFilters: ['category', 'featured', 'availability'],
    searchFields: ['name', 'shortDescription', 'description'],
    defaultSort: { order: 1, name: 1 },
  });

  const [items, total] = await Promise.all([
    ProductModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    ProductModel.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination({ page, limit, total }) };
}

export async function getProduct(slug, { includeUnpublished = false } = {}) {
  const filter = { slug };
  if (!includeUnpublished) Object.assign(filter, PUBLIC_FILTER);

  const product = await ProductModel.findOne(filter).lean();
  if (!product) throw ApiError.notFound('Product not found');
  return product;
}

export async function listFeatured(limit = 4) {
  return ProductModel.find({ ...PUBLIC_FILTER, featured: true })
    .sort({ order: 1, createdAt: -1 })
    .limit(limit)
    .lean();
}

export async function createProduct(payload = {}) {
  const data = normalizeProduct(payload);
  if (!data.name) throw ApiError.validation('Validation failed', [{ field: 'name', message: 'Name is required' }]);

  data.slug = await uniqueSlug(ProductModel, data.slug || data.name);
  return ProductModel.create(data);
}

export async function updateProduct(id, payload = {}) {
  const existing = await ProductModel.findById(id);
  if (!existing) throw ApiError.notFound('Product not found');

  const data = normalizeProduct(payload);
  if (data.slug && data.slug !== existing.slug) {
    data.slug = await uniqueSlug(ProductModel, data.slug, existing._id);
  }

  Object.assign(existing, data);
  await existing.save();
  return existing;
}

export async function deleteProduct(id) {
  const product = await ProductModel.findByIdAndDelete(id);
  if (!product) throw ApiError.notFound('Product not found');
  return product;
}
