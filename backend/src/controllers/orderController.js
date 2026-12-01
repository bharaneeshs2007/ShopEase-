import crypto from 'crypto';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateOrderTotals } from '../utils/orderCalculator.js';

function generateOrderNumber() {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SE-${datePart}-${randomPart}`;
}

export const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod, demoPaymentInfo = {}, notes = '', saveAddress = false } =
    req.body;

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  if (!cart || !cart.items.length) {
    throw new AppError('Your shopping cart is empty.', 400);
  }

  const orderItems = [];
  for (const item of cart.items) {
    const product = item.product;
    if (!product || !product.isActive) {
      throw new AppError('One or more items in your cart are no longer available.', 400);
    }
    if (product.stock < item.quantity) {
      throw new AppError(
        `Insufficient stock for "${product.name}". Available: ${product.stock}.`,
        400
      );
    }
    orderItems.push({
      product: product._id,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0]?.url || '',
      price: product.price,
      originalPrice: product.originalPrice || null,
      quantity: item.quantity,
    });
  }

  // Atomic stock deduction per item with rollback if a concurrent order depletes stock
  const decremented = [];
  try {
    for (const item of orderItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, isActive: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity, soldCount: item.quantity } },
        { new: true }
      );
      if (!updated) {
        throw new AppError(
          `Insufficient stock for "${item.name}". Please review your cart and try again.`,
          409
        );
      }
      decremented.push({ productId: item.product, quantity: item.quantity });
    }
  } catch (err) {
    // Rollback previously decremented stock
    await Promise.all(
      decremented.map((d) =>
        Product.findByIdAndUpdate(d.productId, {
          $inc: { stock: d.quantity, soldCount: -d.quantity },
        })
      )
    );
    throw err;
  }

  const totals = calculateOrderTotals(orderItems);

  let paymentStatus = 'Pending';
  let paymentDetails = {
    methodLabel: 'Cash on Delivery',
    isDemoTransaction: false,
    demoReference: '',
    simulatedCardLast4: '',
    paidAt: null,
  };

  if (paymentMethod === 'DEMO_CARD') {
    const rawDigits = String(demoPaymentInfo.cardLast4 || demoPaymentInfo.cardNumber || '4242').replace(
      /\D/g,
      ''
    );
    const last4 = rawDigits.slice(-4).padStart(4, '0');
    paymentStatus = 'Paid (Demo)';
    paymentDetails = {
      methodLabel: 'Demo Card Payment (Simulated — Not a Real Transaction)',
      isDemoTransaction: true,
      demoReference: `DEMO-CARD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      simulatedCardLast4: last4,
      paidAt: new Date(),
    };
  } else if (paymentMethod === 'DEMO_UPI') {
    paymentStatus = 'Paid (Demo)';
    paymentDetails = {
      methodLabel: 'Demo Instant Pay / UPI (Simulated — Not a Real Transaction)',
      isDemoTransaction: true,
      demoReference: `DEMO-UPI-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      simulatedCardLast4: '',
      paidAt: new Date(),
    };
  }

  const initialStatus = paymentMethod === 'COD' ? 'Pending' : 'Confirmed';
  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    user: req.user._id,
    items: orderItems,
    shippingAddress: {
      fullName: shippingAddress.fullName,
      phone: shippingAddress.phone,
      street: shippingAddress.street,
      city: shippingAddress.city,
      state: shippingAddress.state,
      postalCode: shippingAddress.postalCode,
      country: shippingAddress.country || 'United States',
    },
    paymentMethod,
    paymentStatus,
    paymentDetails,
    itemsPrice: totals.subtotal,
    originalItemsPrice: totals.originalSubtotal,
    discountSavings: totals.discountSavings,
    shippingPrice: totals.shippingPrice,
    taxPrice: totals.taxPrice,
    totalPrice: totals.totalPrice,
    orderStatus: initialStatus,
    statusHistory: [
      {
        status: initialStatus,
        note:
          paymentMethod === 'COD'
            ? 'Order placed with Cash on Delivery.'
            : 'Order placed with simulated demo payment (no real charge).',
        updatedBy: req.user._id,
      },
    ],
    notes,
  });

  // Clear user cart and optionally save shipping address
  const postOrderTasks = [Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } })];

  if (saveAddress) {
    postOrderTasks.push(
      User.findById(req.user._id).then(async (user) => {
        if (!user) return;
        const alreadyExists = user.addresses.some(
          (a) =>
            a.street.toLowerCase() === shippingAddress.street.toLowerCase() &&
            a.postalCode.toLowerCase() === shippingAddress.postalCode.toLowerCase()
        );
        if (!alreadyExists) {
          user.addresses.push({
            label: shippingAddress.label || 'Shipping',
            fullName: shippingAddress.fullName,
            phone: shippingAddress.phone,
            street: shippingAddress.street,
            city: shippingAddress.city,
            state: shippingAddress.state,
            postalCode: shippingAddress.postalCode,
            country: shippingAddress.country || 'United States',
            isDefault: user.addresses.length === 0,
          });
          await user.save();
        }
      })
    );
  }

  await Promise.all(postOrderTasks);

  res.status(201).json({
    success: true,
    message: 'Order placed successfully!',
    order,
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find({ user: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments({ user: req.user._id }),
  ]);

  res.status(200).json({
    success: true,
    orders,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone');
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const isOwner = order.user?._id?.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('You do not have permission to view this order.', 403);
  }

  res.status(200).json({
    success: true,
    order,
  });
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  if (!order.user.equals(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('You do not have permission to cancel this order.', 403);
  }

  if (!['Pending', 'Confirmed'].includes(order.orderStatus)) {
    throw new AppError(
      `Orders with status "${order.orderStatus}" can no longer be cancelled.`,
      400
    );
  }

  order.orderStatus = 'Cancelled';
  order.cancelledAt = new Date();
  if (order.paymentStatus === 'Paid (Demo)' || order.paymentStatus === 'Paid') {
    order.paymentStatus = 'Refunded';
  }
  order.statusHistory.push({
    status: 'Cancelled',
    note: req.body.reason || 'Cancelled by customer.',
    updatedBy: req.user._id,
  });

  await Promise.all([
    order.save(),
    ...order.items.map((item) =>
      Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity, soldCount: -item.quantity },
      })
    ),
  ]);

  res.status(200).json({
    success: true,
    message: 'Order cancelled and inventory restored.',
    order,
  });
});
