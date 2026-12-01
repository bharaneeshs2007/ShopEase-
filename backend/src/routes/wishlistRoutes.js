import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  getWishlist,
  addToWishlist,
  toggleWishlist,
  removeFromWishlist,
  moveWishlistToCart,
} from '../controllers/wishlistController.js';
import { protect } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', getWishlist);

router.post(
  '/',
  [body('productId').isMongoId().withMessage('Valid product ID is required'), validateRequest],
  addToWishlist
);

router.post(
  '/toggle',
  [body('productId').isMongoId().withMessage('Valid product ID is required'), validateRequest],
  toggleWishlist
);

router.post(
  '/:productId/move-to-cart',
  [param('productId').isMongoId().withMessage('Valid product ID is required'), validateRequest],
  moveWishlistToCart
);

router.delete(
  '/:productId',
  [param('productId').isMongoId().withMessage('Valid product ID is required'), validateRequest],
  removeFromWishlist
);

export default router;
