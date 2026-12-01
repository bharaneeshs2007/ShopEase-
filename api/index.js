import { connectDB } from '../backend/src/config/db.js';
import { ensureCatalogSeeded } from '../backend/src/seed/seedData.js';
import app from '../backend/src/app.js';

export default async function handler(req, res) {
  try {
    await connectDB();
    await ensureCatalogSeeded();
  } catch (err) {
    console.error('[ShopEase Vercel DB Error]', err.message);
    if (!req.url?.startsWith('/api/health')) {
      return res.status(503).json({
        success: false,
        message:
          'Database connection failed. Check MONGODB_URI and MongoDB Atlas Network Access (allow 0.0.0.0/0 for Vercel).',
      });
    }
  }

  return app(req, res);
}
