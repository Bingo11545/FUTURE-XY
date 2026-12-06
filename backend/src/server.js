import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase, isInMemoryDatabase } from './config/database.js';
import { seedDatabase } from './db/seed.js';
import { startAnalyticsMaintenance, stopAnalyticsMaintenance } from './modules/analytics/analytics.service.js';
import {
  startSecurityMaintenance,
  stopSecurityMaintenance,
} from './modules/security/security.service.js';
import { ensureSecuritySettings } from './security/settings.js';
import { refreshBlockCache } from './security/blocks.js';
import { verifyEmailConfig } from './services/email.service.js';

async function start() {
  console.log(
    `[api] starting (node ${process.version}, env ${env.nodeEnv}, port ${env.port})`,
  );
  console.log(
    `[api] env presence: MONGODB_URI=${Boolean(env.mongoUri)} CLIENT_URL=${Boolean(env.clientUrl)} ADMIN_URL=${Boolean(env.adminUrl)} SESSION_SECRET=set COOKIE_SECRET=set TRUST_PROXY=${env.trustProxy}`,
  );

  await connectDatabase();

  // Seed the admin and initial content in development, or when the database is
  // genuinely empty. Production never overwrites existing records.
  const result = await seedDatabase({ quiet: false });
  if (result.adminCreated && env.isProduction) {
    console.warn('[seed] admin account created from environment values — change the password after first login');
  }

  // Security state must exist before the first request arrives.
  await ensureSecuritySettings();
  await refreshBlockCache().catch(() => {});

  // Validate SMTP connectivity without exposing credentials; email features stay
  // disabled (and logged) when the host has not configured them yet.
  await verifyEmailConfig();

  // Anonymise old IPs and delete expired analytics records on a schedule.
  startAnalyticsMaintenance();
  // Expire lapsed temporary IP blocks so they stop matching.
  startSecurityMaintenance();

  const app = createApp();
  const isLocalOrigin = (value) =>
    /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(\/|$)/i.test(String(value ?? '').trim());
  const isHosted =
    env.isProduction ||
    Boolean(process.env.HOST) ||
    !isLocalOrigin(env.clientUrl) ||
    !isLocalOrigin(env.adminUrl);
  // Hosting platforms (AletCloud and similar) inject PORT and expect the process
  // to listen on 0.0.0.0. Honour an explicit HOST, otherwise bind to all
  // interfaces whenever we are hosted or running in production.
  const host =
    process.env.HOST ||
    (env.isProduction || isHosted || Boolean(process.env.PORT) ? '0.0.0.0' : '127.0.0.1');

  const server = app.listen(env.port, host, () => {
    console.log(`[api] http://${host}:${env.port}${'/api/v1'} (${env.nodeEnv})`);
    if (!env.isProduction && isHosted) {
      console.warn('[api] running with HTTPS origins while NODE_ENV != production — set NODE_ENV=production in your host env');
    }
    if (isInMemoryDatabase()) console.log('[api] in-memory database — submissions reset on restart');
    console.log(`[security] firewall active (trust proxy hops: ${env.trustProxy})`);
  });

  const shutdown = async (signal) => {
    console.log(`[api] ${signal} received, closing`);
    stopAnalyticsMaintenance();
    stopSecurityMaintenance();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('[api] failed to start:', error?.stack || error);
  console.error(
    '[api] hint: verify NODE_ENV, PORT, MONGODB_URI, CLIENT_URL, ADMIN_URL, SESSION_SECRET, COOKIE_SECRET and TRUST_PROXY in the hosting environment',
  );
  process.exit(1);
});
