import { Router } from 'express';
import { body } from 'express-validator';
import {
  getCategories,
  getCategoryByIdOrSlug,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadCategoryImage } from '../middleware/upload.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.get('/', getCategories);
router.get('/:idOrSlug', getCategoryByIdOrSlug);

router.post(
  '/',
  protect,
  authorize('admin'),
  uploadCategoryImage.single('image'),
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 60 })
      .withMessage('Category name must be between 2 and 60 characters'),
    validateRequest,
  ],
  createCategory
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  uploadCategoryImage.single('image'),
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 60 })
      .withMessage('Category name must be between 2 and 60 characters'),
    validateRequest,
  ],
  updateCategory
);

router.delete('/:id', protect, authorize('admin'), deleteCategory);

export default router;
