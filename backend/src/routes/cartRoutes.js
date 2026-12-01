import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} from '../controllers/cartController.js';
import { protect } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', getCart);

router.post(
  '/',
  [
    body('productId').isMongoId().withMessage('Valid product ID is required'),
    body('quantity')
      .optional()
      .isInt({ min: 1, max: 99 })
      .withMessage('Quantity must be between 1 and 99'),
    validateRequest,
  ],
  addToCart
);

router.put(
  '/:productId',
  [
    param('productId').isMongoId().withMessage('Valid product ID is required'),
    body('quantity').isInt({ min: 0, max: 99 }).withMessage('Quantity must be between 0 and 99'),
    validateRequest,
  ],
  updateCartItem
);

router.delete(
  '/:productId',
  [param('productId').isMongoId().withMessage('Valid product ID is required'), validateRequest],
  removeFromCart
);

router.delete('/', clearCart);

export default router;
