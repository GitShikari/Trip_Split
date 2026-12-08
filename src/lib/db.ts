import mongoose, { Mongoose } from 'mongoose';

export interface DbStatus {
  mode: 'mongodb' | 'local-fallback';
  connected: boolean;
  message: string;
}

interface MongoCache {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
  lastError: string | null;
}

declare global {
  // eslint-disable-next-line no-var
  var __tripsplitMongoCache: MongoCache | undefined;
}

function getMongoCache(): MongoCache {
  if (!globalThis.__tripsplitMongoCache) {
    globalThis.__tripsplitMongoCache = {
      conn: null,
      promise: null,
      lastError: null,
    };
  }
  return globalThis.__tripsplitMongoCache;
}

/**
 * Redacts credentials or raw MongoDB URIs from error messages before throwing or returning.
 */
function sanitizeMongoError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || 'Unknown database error');
  return raw
    .replace(/mongodb(\+srv)?:\/\/[^\s@]+@/gi, 'mongodb$1://***@')
    .replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, 'mongodb$1://[redacted]');
}

/**
 * Checks dynamically whether MONGODB_URI is configured and non-empty.
 */
export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}

/**
 * Serverless-safe cached Mongoose connection using globalThis.__tripsplitMongoCache.
 * Never throws raw connection strings containing credentials.
 */
export async function connectToMongo(): Promise<Mongoose> {
  if (!isMongoConfigured()) {
    throw new Error('MongoDB is not configured (MONGODB_URI is unset).');
  }

  const cache = getMongoCache();

  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  if (mongoose.connection.readyState === 0) {
    cache.conn = null;
  }

  if (!cache.promise) {
    const uri = process.env.MONGODB_URI!.trim();
    cache.lastError = null;
    cache.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 8000,
        connectTimeoutMS: 8000,
        socketTimeoutMS: 30000,
        maxPoolSize: 10,
        minPoolSize: 1,
        maxIdleTimeMS: 60000,
        family: 4,
        bufferCommands: false,
      })
      .then((instance) => {
        cache.conn = instance;
        cache.lastError = null;
        return instance;
      })
      .catch((err) => {
        cache.promise = null;
        cache.conn = null;
        const safeMessage = sanitizeMongoError(err);
        cache.lastError = safeMessage;
        throw new Error(`Unable to connect to MongoDB: ${safeMessage}`);
      });
  }

  return cache.promise;
}

/**
 * Reports active persistence mode and live connectivity status.
 */
export async function getDbStatus(): Promise<DbStatus> {
  if (!isMongoConfigured()) {
    return {
      mode: 'local-fallback',
      connected: true,
      message: 'Using mutex-serialized local JSON fallback store (MONGODB_URI not configured).',
    };
  }

  try {
    await connectToMongo();
    const isConnected = mongoose.connection.readyState === 1;
    return {
      mode: 'mongodb',
      connected: isConnected,
      message: isConnected ? 'Connected to MongoDB.' : 'MongoDB connection is not ready.',
    };
  } catch (err) {
    return {
      mode: 'mongodb',
      connected: false,
      message: sanitizeMongoError(err),
    };
  }
}
