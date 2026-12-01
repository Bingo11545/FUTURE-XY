import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { sendError } from '../utils/ApiResponse.js';
import { EVENT_TYPES, recordSecurityEvent } from '../security/events.js';

// eslint-disable-next-line no-unused-vars -- Express needs the four-argument signature.
export function errorHandler(error, req, res, next) {
  if (error instanceof ApiError) {
    return sendError(res, { message: error.message, statusCode: error.statusCode, errors: error.errors });
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }));
    return sendError(res, { message: 'Validation failed', statusCode: 422, errors });
  }

  if (error instanceof mongoose.Error.CastError) {
    return sendError(res, { message: 'Invalid identifier', statusCode: 400 });
  }

  if (error?.code === 11000) {
    const field = Object.keys(error.keyValue ?? {})[0] ?? 'field';
    return sendError(res, {
      message: `That ${field} is already in use`,
      statusCode: 409,
      errors: [{ field, message: 'Already in use' }],
    });
  }

  if (error?.type === 'entity.parse.failed') {
    recordSecurityEvent({
      type: EVENT_TYPES.MALFORMED,
      severity: 'low',
      action: 'monitor',
      req,
      description: 'Malformed JSON body',
    }).catch(() => {});
    return sendError(res, { message: 'Malformed JSON body', statusCode: 400 });
  }

  if (error?.type === 'entity.too.large') {
    return sendError(res, { message: 'Request body too large', statusCode: 413 });
  }

  // Include the request id for correlation; never log request bodies or cookies.
  console.error(`[error] ${req.id ?? '-'} ${req.method} ${req.originalUrl}:`, error);

  // Server faults are a security signal too (crashes, failed queries, bad
  // configuration). Only the error class and code are stored, never content.
  recordSecurityEvent({
    type: EVENT_TYPES.SERVER_ERROR,
    severity: 'high',
    action: 'review',
    req,
    description: 'Unhandled server error',
    meta: { name: String(error?.name ?? 'Error'), code: String(error?.code ?? '') },
    requiresReview: true,
  }).catch(() => {});

  return sendError(res, {
    message: env.isProduction ? 'Something went wrong' : error.message,
    statusCode: 500,
  });
}
