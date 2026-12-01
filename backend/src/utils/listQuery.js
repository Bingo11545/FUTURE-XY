import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, escapeRegex } from '@futurexy/shared/server';

const SORTABLE_FIELDS = ['createdAt', 'updatedAt', 'publishedAt', 'order', 'title', 'name'];

function parseSort(input, fallback) {
  if (!input) return fallback;
  const descending = String(input).startsWith('-');
  const field = descending ? String(input).slice(1) : String(input);
  if (!SORTABLE_FIELDS.includes(field)) return fallback;
  return { [field]: descending ? -1 : 1 };
}

/**
 * Turns request query strings into Mongo query options.
 * `baseFilter` is applied on top, so public reads can force status filters.
 */
export function buildListQuery(query = {}, { baseFilter = {}, allowedFilters = [], searchFields = [], defaultSort = { createdAt: -1 } } = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Number.parseInt(query.limit, 10) || DEFAULT_PAGE_SIZE));

  const filter = { ...baseFilter };

  for (const key of allowedFilters) {
    const value = query[key];
    // Only plain strings are accepted, so `?field[$ne]=x` can never leak in.
    if (typeof value !== 'string' || value === '') continue;
    filter[key] = value === 'true' ? true : value === 'false' ? false : value;
  }

  const search = typeof query.search === 'string' ? query.search.trim() : '';
  if (search && searchFields.length > 0) {
    const pattern = escapeRegex(search);
    filter.$or = searchFields.map((field) => ({ [field]: { $regex: pattern, $options: 'i' } }));
  }

  return {
    filter,
    sort: parseSort(query.sort, defaultSort),
    skip: (page - 1) * limit,
    limit,
    page,
  };
}
