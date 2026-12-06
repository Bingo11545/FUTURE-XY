import mongoose from 'mongoose';
import { env } from './env.js';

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
  await mongoose.connect(uri, {
    dbName: 'future-xy',
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });
  console.log(`[db] connected (${isInMemoryDatabase() ? 'in-memory' : 'mongodb'})`);
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
