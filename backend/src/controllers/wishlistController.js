import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import { AppError } from '../middleware/errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getHydratedCart } from './cartController.js';

async function getHydratedWishlist(userId) {
  let wishlist = await Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    match: { isActive: true },
    populate: { path: 'category', select: 'name slug' },
    select: '-reviews',
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, products: [] });
  }

  const activeProducts = (wishlist.products || []).filter(Boolean);
  if (activeProducts.length !== wishlist.products.length) {
    wishlist.products = activeProducts.map((p) => p._id);
    await wishlist.save();
  }

  return activeProducts;
}

export const getWishlist = asyncHandler(async (req, res) => {
  const products = await getHydratedWishlist(req.user._id);
  res.status(200).json({
    success: true,
    products,
  });
});

export const addToWishlist = asyncHandler(async (req, res) => {
  const productId = req.body.productId || req.params.productId;
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Product not found.', 404);
  }

  await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $addToSet: { products: product._id } },
    { upsert: true, new: true }
  );

  const products = await getHydratedWishlist(req.user._id);
  res.status(200).json({
    success: true,
    message: `"${product.name}" saved to your wishlist.`,
    products,
  });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const productId = req.body.productId || req.params.productId;
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Product not found.', 404);
  }

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [] });
  }

  const exists = wishlist.products.some((id) => id.equals(product._id));
  if (exists) {
    wishlist.products = wishlist.products.filter((id) => !id.equals(product._id));
  } else {
    wishlist.products.push(product._id);
  }

  await wishlist.save();
  const products = await getHydratedWishlist(req.user._id);

  res.status(200).json({
    success: true,
    inWishlist: !exists,
    message: exists
      ? `"${product.name}" removed from wishlist.`
      : `"${product.name}" added to wishlist.`,
    products,
  });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $pull: { products: productId } }
  );

  const products = await getHydratedWishlist(req.user._id);
  res.status(200).json({
    success: true,
    message: 'Removed from wishlist.',
    products,
  });
});

export const moveWishlistToCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Product is no longer available.', 404);
  }
  if (product.stock <= 0) {
    throw new AppError(`"${product.name}" is currently out of stock.`, 400);
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  const existingItem = cart.items.find((item) => item.product.equals(product._id));
  const nextQty = (existingItem ? existingItem.quantity : 0) + 1;
  if (nextQty > product.stock) {
    throw new AppError(
      `Only ${product.stock} unit(s) of "${product.name}" available in stock.`,
      400
    );
  }

  if (existingItem) {
    existingItem.quantity = nextQty;
  } else {
    cart.items.push({ product: product._id, quantity: 1 });
  }

  await Promise.all([
    cart.save(),
    Wishlist.findOneAndUpdate({ user: req.user._id }, { $pull: { products: product._id } }),
  ]);

  const [products, hydratedCart] = await Promise.all([
    getHydratedWishlist(req.user._id),
    getHydratedCart(req.user._id),
  ]);

  res.status(200).json({
    success: true,
    message: `Moved "${product.name}" to your cart.`,
    products,
    cart: hydratedCart,
  });
});
