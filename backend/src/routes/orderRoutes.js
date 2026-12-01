import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelMyOrder,
} from '../controllers/orderController.js';
import { protect } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.post(
  '/',
  [
    body('shippingAddress.fullName')
      .trim()
      .notEmpty()
      .withMessage('Full name is required for shipping'),
    body('shippingAddress.phone')
      .trim()
      .notEmpty()
      .withMessage('Phone number is required for shipping'),
    body('shippingAddress.street')
      .trim()
      .notEmpty()
      .withMessage('Street address is required for shipping'),
    body('shippingAddress.city').trim().notEmpty().withMessage('City is required for shipping'),
    body('shippingAddress.state')
      .trim()
      .notEmpty()
      .withMessage('State / Province is required for shipping'),
    body('shippingAddress.postalCode')
      .trim()
      .notEmpty()
      .withMessage('Postal code is required for shipping'),
    body('paymentMethod')
      .isIn(['COD', 'DEMO_CARD', 'DEMO_UPI'])
      .withMessage('Payment method must be COD, DEMO_CARD, or DEMO_UPI'),
    validateRequest,
  ],
  createOrder
);

router.get('/my', getMyOrders);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Valid order ID is required'), validateRequest],
  getOrderById
);

router.put(
  '/:id/cancel',
  [param('id').isMongoId().withMessage('Valid order ID is required'), validateRequest],
  cancelMyOrder
);

export default router;
