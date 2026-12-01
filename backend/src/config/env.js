import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopease',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

if (!env.jwtSecret) {
  if (env.nodeEnv === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
  }
  console.warn(
    '[ShopEase] Warning: JWT_SECRET is not set in backend/.env. Set JWT_SECRET before deploying or authenticating.'
  );
}

export default env;
