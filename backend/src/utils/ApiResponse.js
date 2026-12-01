import { apiError, apiSuccess } from '@futurexy/shared/server';

export function sendSuccess(res, { data = null, message = 'Request successful', statusCode = 200, pagination = null } = {}) {
  return res.status(statusCode).json(apiSuccess(data, message, pagination));
}

export function sendError(res, { message = 'Something went wrong', statusCode = 500, errors = [] } = {}) {
  return res.status(statusCode).json(apiError(message, errors));
}

/** Standard pagination metadata for list endpoints. */
export function buildPagination({ page, limit, total }) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
}
