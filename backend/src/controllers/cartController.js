import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { AppError } from '../middleware/errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateOrderTotals } from '../utils/orderCalculator.js';

export async function getHydratedCart(userId) {
  let cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    populate: { path: 'category', select: 'name slug' },
  });

  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  let dirty = false;
  const validItems = [];

  for (const item of cart.items) {
    const product = item.product;
    if (!product || !product.isActive) {
      dirty = true;
      continue;
    }
    if (product.stock <= 0) {
      // Keep out-of-stock flag in response OR keep qty 1? Let's keep item with quantity clamped or flag so user sees notice, or remove?
      // Better UX: clamp to available stock if >0, or mark available=false without losing awareness, wait: checkout validates stock.
      validItems.push({
        product,
        quantity: item.quantity,
        inStock: false,
      });
      continue;
    }
    if (item.quantity > product.stock) {
      item.quantity = product.stock;
      dirty = true;
    }
    validItems.push({
      product,
      quantity: item.quantity,
      inStock: true,
    });
  }

  if (dirty) {
    cart.items = validItems.map((i) => ({ product: i.product._id, quantity: i.quantity }));
    await cart.save();
  }

  const formattedItems = validItems.map((entry) => ({
    product: entry.product,
    quantity: entry.quantity,
    inStock: entry.inStock,
    lineTotal: Math.round((entry.product.price * entry.quantity + Number.EPSILON) * 100) / 100,
  }));

  const summary = calculateOrderTotals(
    formattedItems.map((i) => ({
      price: i.product.price,
      originalPrice: i.product.originalPrice,
      quantity: i.quantity,
    }))
  );

  return {
    _id: cart._id,
    items: formattedItems,
    summary,
  };
}

export const getCart = asyncHandler(async (req, res) => {
  const cart = await getHydratedCart(req.user._id);
  res.status(200).json({
    success: true,
    cart,
  });
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const qtyToAdd = Math.max(1, parseInt(quantity, 10) || 1);

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Product not found or is no longer available.', 404);
  }

  if (product.stock <= 0) {
    throw new AppError('This product is currently out of stock.', 400);
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  const existingItem = cart.items.find((item) => item.product.equals(product._id));
  const nextQuantity = (existingItem ? existingItem.quantity : 0) + qtyToAdd;

  if (nextQuantity > product.stock) {
    throw new AppError(
      `Only ${product.stock} unit(s) of "${product.name}" available in stock.`,
      400
    );
  }

  if (existingItem) {
    existingItem.quantity = nextQuantity;
  } else {
    cart.items.push({ product: product._id, quantity: qtyToAdd });
  }

  await cart.save();
  const hydrated = await getHydratedCart(req.user._id);

  res.status(200).json({
    success: true,
    message: `Added "${product.name}" to your cart.`,
    cart: hydrated,
  });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const quantity = parseInt(req.body.quantity, 10);

  if (Number.isNaN(quantity)) {
    throw new AppError('Quantity must be a valid number.', 400);
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] });
  }

  if (quantity <= 0) {
    cart.items = cart.items.filter((item) => !item.product.equals(productId));
    await cart.save();
    const hydrated = await getHydratedCart(req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Item removed from cart.',
      cart: hydrated,
    });
  }

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    cart.items = cart.items.filter((item) => !item.product.equals(productId));
    await cart.save();
    throw new AppError('Product is no longer available.', 404);
  }

  if (quantity > product.stock) {
    throw new AppError(
      `Only ${product.stock} unit(s) of "${product.name}" available in stock.`,
      400
    );
  }

  const existingItem = cart.items.find((item) => item.product.equals(product._id));
  if (!existingItem) {
    cart.items.push({ product: product._id, quantity });
  } else {
    existingItem.quantity = quantity;
  }

  await cart.save();
  const hydrated = await getHydratedCart(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Cart quantity updated.',
    cart: hydrated,
  });
});

export const removeFromCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const cart = await Cart.findOne({ user: req.user._id });

  if (cart) {
    cart.items = cart.items.filter((item) => !item.product.equals(productId));
    await cart.save();
  }

  const hydrated = await getHydratedCart(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Item removed from cart.',
    cart: hydrated,
  });
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { $set: { items: [] } },
    { upsert: true }
  );

  const hydrated = await getHydratedCart(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Cart cleared.',
    cart: hydrated,
  });
});
