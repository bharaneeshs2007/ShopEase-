import { Router } from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
  addAddress,
  updateAddress,
  deleteAddress,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

const addressValidators = [
  body('fullName').trim().notEmpty().withMessage('Recipient full name is required'),
  body('phone').trim().notEmpty().withMessage('Phone number is required'),
  body('street').trim().notEmpty().withMessage('Street address is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('state').trim().notEmpty().withMessage('State / Province is required'),
  body('postalCode').trim().notEmpty().withMessage('Postal code is required'),
];

router.post(
  '/register',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    validateRequest,
  ],
  register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address'),
    body('password').notEmpty().withMessage('Password is required'),
    validateRequest,
  ],
  login
);

router.post('/logout', logout);
router.get('/me', protect, getMe);

router.put(
  '/profile',
  protect,
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters'),
    body('phone').optional().trim().isLength({ max: 30 }).withMessage('Phone number is too long'),
    validateRequest,
  ],
  updateProfile
);

router.put(
  '/password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters long'),
    validateRequest,
  ],
  changePassword
);

router.post('/addresses', protect, [...addressValidators, validateRequest], addAddress);
router.put(
  '/addresses/:addressId',
  protect,
  [
    body('fullName').optional().trim().notEmpty().withMessage('Recipient name cannot be empty'),
    body('phone').optional().trim().notEmpty().withMessage('Phone number cannot be empty'),
    body('street').optional().trim().notEmpty().withMessage('Street address cannot be empty'),
    body('city').optional().trim().notEmpty().withMessage('City cannot be empty'),
    body('state').optional().trim().notEmpty().withMessage('State cannot be empty'),
    body('postalCode').optional().trim().notEmpty().withMessage('Postal code cannot be empty'),
    validateRequest,
  ],
  updateAddress
);
router.delete('/addresses/:addressId', protect, deleteAddress);

export default router;
