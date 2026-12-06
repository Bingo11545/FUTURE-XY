import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { databaseState } from './config/database.js';
import { corsOptions, rejectDisallowedOrigins } from './config/cors.js';
import { API_PREFIX } from '@futurexy/shared/server';
import { apiLimiter } from './middleware/rateLimiter.js';
import { sanitizeInput } from './middleware/sanitizeInput.js';
import { csrfProtection } from './middleware/csrfProtection.js';
import { requestContext } from './middleware/requestContext.js';
import { ipGuard, requestFirewall, securityMonitor } from './middleware/security.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { adminRouter, apiRouter } from './routes/index.js';

export function createApp() {
  const app = express();

  // Only the first proxy hop is trusted; set TRUST_PROXY when the host uses more.
  app.set('trust proxy', env.trustProxy);
  app.disable('x-powered-by');
  app.set('etag', false);

  app.use(requestContext);

  app.use(
    helmet({
      // This host serves JSON only, so nothing may be loaded from it.
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'none'"],
          baseUri: ["'none'"],
          frameAncestors: ["'none'"],
          formAction: ["'none'"],
          objectSrc: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      referrerPolicy: { policy: 'no-referrer' },
      frameguard: { action: 'deny' },
      hsts: env.isProduction
        ? { maxAge: 15552000, includeSubDomains: true, preload: false }
        : false,
    }),
  );

  app.use((_req, res, next) => {
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
    );
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    next();
  });

  /*
   * Defense in depth, in order of cost:
   *   ipGuard         - blocked addresses never reach parsing or the database
   *   requestFirewall - methods, URL length, content type, timeouts, delays
   *   CORS and CSRF   - origin allowlist for browser requests
   *   securityMonitor - scanners, injection patterns, automated clients
   */
  app.use(ipGuard);
  app.use(requestFirewall);

  app.use(cors(corsOptions));
  app.use(rejectDisallowedOrigins);
  app.use(compression());
  app.use(express.json({ limit: '200kb' }));
  app.use(express.urlencoded({ extended: false, limit: '200kb' }));
  app.use(cookieParser(env.cookieSecret));
  app.use(csrfProtection);
  app.use(sanitizeInput);
  app.use(securityMonitor);

  app.get('/robots.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.status(200).send('User-agent: *\nDisallow: /\n');
  });

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      message: 'FUTURE XY API',
      data: { docs: `${API_PREFIX}/health`, version: 'v1' },
      pagination: null,
    });
  });

  // Platform-friendly liveness/readiness probes. /health stays cheap and never
  // depends on the database; /ready reports 503 until MongoDB is connected.
  const sendHealth = (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'FUTURE XY API is running',
      data: { status: 'ok', database: databaseState(), uptime: Math.round(process.uptime()) },
      pagination: null,
    });
  };
  const sendReady = (_req, res) => {
    const ready = databaseState() === 'connected';
    res.status(ready ? 200 : 503).json({
      success: ready,
      message: ready ? 'ready' : 'database not connected',
      data: { status: ready ? 'ready' : 'not_ready', database: databaseState(), uptime: Math.round(process.uptime()) },
      pagination: null,
    });
  };
  app.get('/health', sendHealth);
  app.get('/healthz', sendHealth);
  app.get('/ready', sendReady);
  app.get('/readyz', sendReady);

  app.use(API_PREFIX, apiLimiter, apiRouter);
  app.use(`${API_PREFIX}/admin`, apiLimiter, adminRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
