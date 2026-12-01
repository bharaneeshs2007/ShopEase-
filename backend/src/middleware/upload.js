import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { AppError } from './errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsRoot = path.resolve(__dirname, '../../uploads');

const isServerless = Boolean(process.env.VERCEL);

function ensureDir(dirPath) {
  if (isServerless) return;
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

export function uploadedFileToUrl(file, folderName) {
  if (!file) return '';
  if (file.buffer) {
    return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
  }
  return `/uploads/${folderName}/${file.filename}`;
}

const allowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
const allowedMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

function createUploadMiddleware(folderName) {
  const storage = isServerless
    ? multer.memoryStorage()
    : (() => {
        const targetDir = path.join(uploadsRoot, folderName);
        ensureDir(targetDir);

        return multer.diskStorage({
          destination(_req, _file, cb) {
            ensureDir(targetDir);
            cb(null, targetDir);
          },
          filename(_req, file, cb) {
            const ext = path.extname(file.originalname).toLowerCase();
            const base = path
              .basename(file.originalname, ext)
              .toLowerCase()
              .replace(/[^a-z0-9]/g, '-')
              .replace(/-+/g, '-')
              .slice(0, 32);
            const unique = crypto.randomBytes(5).toString('hex');
            cb(null, `${base || 'img'}-${Date.now()}-${unique}${ext}`);
          },
        });
      })();

  function fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.has(ext) || !allowedMimeTypes.has(file.mimetype)) {
      return cb(new AppError('Only JPG, PNG, WebP, or GIF image files are allowed.', 400));
    }
    cb(null, true);
  }

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: isServerless ? 1.5 * 1024 * 1024 : 5 * 1024 * 1024, // 1.5MB on serverless, 5MB locally
      files: 8,
    },
  });
}

export const uploadProductImages = createUploadMiddleware('products');
export const uploadCategoryImage = createUploadMiddleware('categories');
