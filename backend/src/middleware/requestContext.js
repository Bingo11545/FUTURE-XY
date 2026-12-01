import { randomUUID } from 'node:crypto';

/** Gives every request an id that appears in logs and in the response header. */
export function requestContext(req, res, next) {
  req.id = randomUUID();
  res.setHeader('X-Request-Id', req.id);
  next();
}
