import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  getDashboardStats,
  getAdminProducts,
  uploadAdminImages,
  getAdminOrders,
  updateOrderStatus,
  getAdminUsers,
  updateAdminUser,
  deleteAdminUser,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadProductImages } from '../middleware/upload.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/stats', getDashboardStats);
router.get('/products', getAdminProducts);
router.post('/upload', uploadProductImages.array('images', 8), uploadAdminImages);

router.get('/orders', getAdminOrders);
router.put(
  '/orders/:id/status',
  [
    param('id').isMongoId().withMessage('Valid order ID is required'),
    body('orderStatus')
      .isIn(['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'])
      .withMessage('Invalid order status'),
    validateRequest,
  ],
  updateOrderStatus
);

router.get('/users', getAdminUsers);
router.put(
  '/users/:id',
  [
    param('id').isMongoId().withMessage('Valid user ID is required'),
    body('role')
      .optional()
      .isIn(['customer', 'admin'])
      .withMessage('Role must be customer or admin'),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
    validateRequest,
  ],
  updateAdminUser
);
router.delete(
  '/users/:id',
  [param('id').isMongoId().withMessage('Valid user ID is required'), validateRequest],
  deleteAdminUser
);

export default router;
