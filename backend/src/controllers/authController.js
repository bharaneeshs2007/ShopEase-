import User from '../models/User.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';
import { AppError } from '../middleware/errorHandler.js';
import { signAuthToken } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  // Explicitly force customer role; admin accounts must be created securely via CLI or existing admin.
  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    phone: phone || '',
    role: 'customer',
  });

  await Promise.all([
    Cart.create({ user: user._id, items: [] }),
    Wishlist.create({ user: user._id, products: [] }),
  ]);

  const token = signAuthToken(user);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email).toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact support.', 403);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signAuthToken(user);

  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: user.toJSON(),
  });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie('token');
  res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  res.status(200).json({
    success: true,
    user,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user,
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.password = newPassword;
  await user.save();

  const token = signAuthToken(user);

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
    token,
  });
});

export const addAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const { label, fullName, phone, street, city, state, postalCode, country, isDefault } = req.body;

  const shouldBeDefault = Boolean(isDefault) || user.addresses.length === 0;
  if (shouldBeDefault) {
    user.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  user.addresses.push({
    label: label || 'Home',
    fullName,
    phone,
    street,
    city,
    state,
    postalCode,
    country: country || 'United States',
    isDefault: shouldBeDefault,
  });

  await user.save();

  res.status(201).json({
    success: true,
    message: 'Address saved.',
    addresses: user.addresses,
    user,
  });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const address = user.addresses.id(req.params.addressId);
  if (!address) {
    throw new AppError('Address not found.', 404);
  }

  const fields = ['label', 'fullName', 'phone', 'street', 'city', 'state', 'postalCode', 'country'];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      address[field] = req.body[field];
    }
  }

  if (req.body.isDefault) {
    user.addresses.forEach((addr) => {
      addr.isDefault = addr._id.equals(address._id);
    });
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Address updated.',
    addresses: user.addresses,
    user,
  });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const address = user.addresses.id(req.params.addressId);
  if (!address) {
    throw new AppError('Address not found.', 404);
  }

  const wasDefault = address.isDefault;
  address.deleteOne();

  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Address removed.',
    addresses: user.addresses,
    user,
  });
});
