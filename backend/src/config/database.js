import mongoose from 'mongoose';
import { env } from './env.js';
import { assertClientUsesTls } from './mongoTls.js';

let memoryServer = null;

export const isInMemoryDatabase = () => memoryServer !== null;

export const databaseState = () =>
  mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';

/**
 * Uses MONGODB_URI when provided. In development without a URI it starts a
 * temporary in-memory MongoDB so the project runs before Atlas is configured.
 */
export async function connectDatabase() {
  let uri = env.mongoUri;

  if (!uri) {
    if (env.isProduction) {
      throw new Error('[db] MONGODB_URI is required in production');
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({ instance: { dbName: 'future-xy' } });
    uri = memoryServer.getUri('future-xy');
    console.warn('[db] MONGODB_URI is not set — using temporary in-memory MongoDB (data resets on restart)');
  }

  // Query safety is handled explicitly: request bodies are sanitised in
  // middleware and list filters only accept plain strings, so operator
  // injection cannot reach a query (sanitizeFilter would also rewrite our own
  // legitimate $in/$gt filters).
  //
  // Production connections are pinned to TLS here and then checked again after
  // the handshake, so neither a URI typo nor a driver default can downgrade the
  // connection to plaintext.
  await mongoose.connect(uri, {
    dbName: 'future-xy',
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    ...(env.mongoTlsRequired
      ? { tls: true, tlsAllowInvalidCertificates: false, tlsAllowInvalidHostnames: false }
      : {}),
  });

  if (env.mongoTlsRequired) assertEncryptedConnection();

  console.log(`[db] connected (${isInMemoryDatabase() ? 'in-memory' : 'mongodb'})`);
}

/**
 * Reads the TLS state the driver actually resolved, not the URI text. Some
 * driver or platform combinations ignore a URI parameter, so the connected
 * client is the only trustworthy source. Only an explicit `tls: false` stops
 * startup: an unreadable options object must not take a working API down.
 */
function assertEncryptedConnection() {
  const connection = mongoose.connection;
  const client = connection.getClient?.() ?? connection.client ?? null;

  assertClientUsesTls(client, {
    disconnect: () => {
      mongoose.disconnect().catch(() => {});
    },
  });
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
