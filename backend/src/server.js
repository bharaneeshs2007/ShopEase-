import crypto from 'crypto';
import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { ensureCatalogSeeded } from './seed/seedData.js';
import app from './app.js';

if (!env.jwtSecret && env.nodeEnv !== 'production') {
  // Ephemeral development fallback only when JWT_SECRET is omitted locally; tokens invalidate on restart.
  env.jwtSecret = crypto.randomBytes(32).toString('hex');
  console.warn(
    '[ShopEase] Generated ephemeral JWT secret for this session. Configure JWT_SECRET in backend/.env for persistent logins.'
  );
}

let server;

async function startServer() {
  try {
    await connectDB();
    const seedResult = await ensureCatalogSeeded();
    if (seedResult?.seeded) {
      console.log('[ShopEase Seed] Fresh database detected — seeded catalog:', seedResult.summary);
    }
    server = app.listen(env.port, () => {
      console.log(`[ShopEase API] Running on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('[ShopEase Startup Error] Could not connect to MongoDB:', err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`[ShopEase] Received ${signal}, shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
