import { Router } from 'express';
import { body } from 'express-validator';
import {
  getProducts,
  getProductByIdOrSlug,
  createProduct,
  updateProduct,
  deleteProduct,
  upsertProductReview,
} from '../controllers/productController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadProductImages } from '../middleware/upload.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.get('/', getProducts);
router.get('/:idOrSlug', getProductByIdOrSlug);

router.post(
  '/:id/reviews',
  protect,
  [
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be a whole number from 1 to 5'),
    body('comment')
      .trim()
      .isLength({ min: 3, max: 1000 })
      .withMessage('Review comment must be between 3 and 1000 characters'),
    validateRequest,
  ],
  upsertProductReview
);

router.post(
  '/',
  protect,
  authorize('admin'),
  uploadProductImages.array('images', 8),
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 140 })
      .withMessage('Product name must be between 2 and 140 characters'),
    body('description')
      .trim()
      .isLength({ min: 5 })
      .withMessage('Product description is required (minimum 5 characters)'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a valid non-negative number'),
    body('originalPrice')
      .optional({ values: 'falsy' })
      .isFloat({ min: 0 })
      .withMessage('Original price must be a non-negative number'),
    body('category').isMongoId().withMessage('Valid category ID is required'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative whole number'),
    validateRequest,
  ],
  createProduct
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  uploadProductImages.array('images', 8),
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 140 })
      .withMessage('Product name must be between 2 and 140 characters'),
    body('price')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Price must be a valid non-negative number'),
    body('originalPrice')
      .optional({ values: 'falsy' })
      .isFloat({ min: 0 })
      .withMessage('Original price must be a non-negative number'),
    body('category').optional().isMongoId().withMessage('Valid category ID is required'),
    body('stock')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Stock must be a non-negative whole number'),
    validateRequest,
  ],
  updateProduct
);

router.delete('/:id', protect, authorize('admin'), deleteProduct);

export default router;
