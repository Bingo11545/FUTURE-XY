import { validateValues } from '@futurexy/shared/server';
import { ApiError } from '../utils/ApiError.js';

/**
 * Reuses the exact rule map the frontend form uses, so client and server never
 * disagree about what is valid.
 */
export function validateRequest(schema, source = 'body') {
  return (req, _res, next) => {
    const values = (source === 'query' ? req.query : req.body) ?? {};
    const errors = validateValues(schema, values);

    const list = Object.entries(errors).map(([field, message]) => ({ field, message }));
    if (list.length > 0) {
      next(ApiError.validation(list[0]?.message || 'Validation failed', list));
      return;
    }

    if (source === 'body') req.validated = values;
    next();
  };
}
