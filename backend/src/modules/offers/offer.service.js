import { OfferModel } from '../../models/Offer.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/ApiResponse.js';
import { buildListQuery } from '../../utils/listQuery.js';
import { cleanStringList, pickFields } from '../../utils/pickFields.js';

const OFFER_FIELDS = [
  'title',
  'subtitle',
  'description',
  'badge',
  'price',
  'currency',
  'period',
  'points',
  'product',
  'ctaLabel',
  'startsAt',
  'expiresAt',
  'featured',
  'isActive',
  'order',
];

/** Active offers that have started and not expired. */
const liveFilter = () => ({
  isActive: true,
  $and: [
    { $or: [{ startsAt: null }, { startsAt: { $lte: new Date() } }] },
    { $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
  ],
});

function normalizeOffer(payload = {}) {
  const data = pickFields(payload, OFFER_FIELDS);
  if (Array.isArray(payload.points)) data.points = cleanStringList(payload.points);
  return data;
}

export async function listLiveOffers() {
  return OfferModel.find(liveFilter())
    .sort({ featured: -1, order: 1 })
    .populate('product', 'name slug')
    .lean();
}

export async function listOffers(query = {}, { includeHidden = false } = {}) {
  const { filter, sort, skip, limit, page } = buildListQuery(query, {
    baseFilter: includeHidden ? {} : liveFilter(),
    allowedFilters: ['featured', 'isActive'],
    searchFields: ['title', 'subtitle', 'description'],
    defaultSort: { order: 1, createdAt: -1 },
  });

  const [items, total] = await Promise.all([
    OfferModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    OfferModel.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination({ page, limit, total }) };
}

export async function createOffer(payload = {}) {
  const data = normalizeOffer(payload);
  if (!data.title) throw ApiError.validation('Validation failed', [{ field: 'title', message: 'Title is required' }]);
  return OfferModel.create(data);
}

export async function updateOffer(id, payload = {}) {
  const data = normalizeOffer(payload);
  const offer = await OfferModel.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!offer) throw ApiError.notFound('Offer not found');
  return offer;
}

export async function deleteOffer(id) {
  const offer = await OfferModel.findByIdAndDelete(id);
  if (!offer) throw ApiError.notFound('Offer not found');
  return offer;
}
