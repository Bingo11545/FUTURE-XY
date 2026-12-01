import { allowedOrigins } from './env.js';
import { sendError } from '../utils/ApiResponse.js';

const isAllowedOrigin = (origin) => !origin || allowedOrigins.includes(origin);

export const corsOptions = {
  origin(origin, callback) {
    // Same-origin requests and tools such as curl send no Origin header.
    // A disallowed origin gets no CORS headers; rejectDisallowedOrigins then
    // answers 403 with an explanation instead of an opaque 500.
    callback(null, isAllowedOrigin(origin));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
  optionsSuccessStatus: 204,
};

export function rejectDisallowedOrigins(req, res, next) {
  const origin = req.get('origin');
  if (isAllowedOrigin(origin)) {
    next();
    return;
  }

  sendError(res, {
    message: `Origin ${origin} is not allowed. Add it to CLIENT_URL or ADMIN_URL in .env.`,
    statusCode: 403,
  });
}
