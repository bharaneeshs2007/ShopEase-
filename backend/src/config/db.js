import mongoose from 'mongoose';
import env from './env.js';

let cachedConnectionPromise = null;

export async function connectDB(uri = env.mongodbUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cachedConnectionPromise) {
    return cachedConnectionPromise;
  }

  mongoose.set('strictQuery', true);

  cachedConnectionPromise = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 8000,
    })
    .then((conn) => {
      if (env.nodeEnv !== 'test') {
        console.log(
          `[ShopEase DB] Connected to MongoDB: ${conn.connection.host}/${conn.connection.name}`
        );
      }
      return conn.connection;
    })
    .catch((err) => {
      cachedConnectionPromise = null;
      throw err;
    });

  return cachedConnectionPromise;
}

export async function disconnectDB() {
  cachedConnectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
