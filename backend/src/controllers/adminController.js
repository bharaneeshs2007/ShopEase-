import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import { AppError } from '../middleware/errorHandler.js';
import { uploadedFileToUrl } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const VALID_ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    totalProducts,
    activeProducts,
    totalCategories,
    totalCustomers,
    totalOrders,
    revenueAgg,
    statusBreakdown,
    lowStockProducts,
    recentOrders,
  ] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ isActive: true }),
    Category.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Order.countDocuments(),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalPrice' },
          averageOrderValue: { $avg: '$totalPrice' },
        },
      },
    ]),
    Order.aggregate([
      { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
    ]),
    Product.find({ stock: { $lte: 5 }, isActive: true })
      .populate('category', 'name')
      .select('name slug stock price images category')
      .sort({ stock: 1 })
      .limit(8)
      .lean(),
    Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const statusMap = VALID_ORDER_STATUSES.reduce((acc, s) => {
    acc[s] = 0;
    return acc;
  }, {});
  for (const row of statusBreakdown) {
    statusMap[row._id] = row.count;
  }

  res.status(200).json({
    success: true,
    stats: {
      totalRevenue: Math.round(((revenueAgg[0]?.totalRevenue || 0) + Number.EPSILON) * 100) / 100,
      averageOrderValue:
        Math.round(((revenueAgg[0]?.averageOrderValue || 0) + Number.EPSILON) * 100) / 100,
      totalOrders,
      totalProducts,
      activeProducts,
      totalCategories,
      totalCustomers,
      ordersByStatus: statusMap,
      lowStockProducts,
      recentOrders,
    },
  });
});

export const getAdminProducts = asyncHandler(async (req, res) => {
  const { search = '', category = '', status = 'all', page = 1, limit = 20 } = req.query;

  const filter = {};
  if (category && category !== 'all') filter.category = category;
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (status === 'low_stock') filter.stock = { $lte: 5 };
  if (status === 'out_of_stock') filter.stock = 0;

  if (search && String(search).trim()) {
    const q = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(q, 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { sku: regex }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .select('-reviews')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    products,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const uploadAdminImages = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (!files.length) {
    throw new AppError('Please select at least one image file to upload.', 400);
  }

  const uploaded = files.map((file) => ({
    url: uploadedFileToUrl(file, 'products'),
    filename: file.filename || file.originalname,
    originalName: file.originalname,
  }));

  res.status(201).json({
    success: true,
    message: `${uploaded.length} image(s) uploaded successfully.`,
    images: uploaded,
  });
});

export const getAdminOrders = asyncHandler(async (req, res) => {
  const { status = 'all', search = '', page = 1, limit = 20 } = req.query;
  const filter = {};

  if (status && status !== 'all') {
    filter.orderStatus = status;
  }

  if (search && String(search).trim()) {
    const q = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(q, 'i');
    const matchedUsers = await User.find({ $or: [{ name: regex }, { email: regex }] })
      .select('_id')
      .lean();
    const userIds = matchedUsers.map((u) => u._id);

    filter.$or = [
      { orderNumber: regex },
      { 'shippingAddress.fullName': regex },
      ...(userIds.length ? [{ user: { $in: userIds } }] : []),
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    orders,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus, note = '' } = req.body;
  if (!VALID_ORDER_STATUSES.includes(orderStatus)) {
    throw new AppError(`Invalid order status: ${orderStatus}`, 400);
  }

  const order = await Order.findById(req.params.id).populate('user', 'name email phone');
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const previousStatus = order.orderStatus;
  if (previousStatus === 'Cancelled' && orderStatus !== 'Cancelled') {
    throw new AppError('A cancelled order cannot be reopened.', 400);
  }

  order.orderStatus = orderStatus;
  order.statusHistory.push({
    status: orderStatus,
    note: note || `Status updated from ${previousStatus} to ${orderStatus} by admin.`,
    updatedBy: req.user._id,
  });

  if (orderStatus === 'Delivered') {
    order.deliveredAt = new Date();
    if (order.paymentMethod === 'COD') {
      order.paymentStatus = 'Paid';
      order.paymentDetails.paidAt = new Date();
    }
  }

  if (orderStatus === 'Cancelled' && previousStatus !== 'Cancelled') {
    order.cancelledAt = new Date();
    if (order.paymentStatus === 'Paid (Demo)' || order.paymentStatus === 'Paid') {
      order.paymentStatus = 'Refunded';
    }
    await Promise.all(
      order.items.map((item) =>
        Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity, soldCount: -item.quantity },
        })
      )
    );
  }

  await order.save();

  res.status(200).json({
    success: true,
    message: `Order ${order.orderNumber} updated to "${orderStatus}".`,
    order,
  });
});

export const getAdminUsers = asyncHandler(async (req, res) => {
  const { search = '', role = 'all', page = 1, limit = 20 } = req.query;
  const filter = {};

  if (role && role !== 'all') filter.role = role;
  if (search && String(search).trim()) {
    const q = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(q, 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const orderStats = await Order.aggregate([
    { $match: { user: { $in: userIds } } },
    {
      $group: {
        _id: '$user',
        orderCount: { $sum: 1 },
        totalSpent: {
          $sum: { $cond: [{ $ne: ['$orderStatus', 'Cancelled'] }, '$totalPrice', 0] },
        },
      },
    },
  ]);

  const statsMap = new Map(orderStats.map((s) => [String(s._id), s]));
  const enrichedUsers = users.map((u) => {
    const st = statsMap.get(String(u._id));
    return {
      ...u,
      orderCount: st?.orderCount || 0,
      totalSpent: Math.round(((st?.totalSpent || 0) + Number.EPSILON) * 100) / 100,
    };
  });

  res.status(200).json({
    success: true,
    users: enrichedUsers,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const updateAdminUser = asyncHandler(async (req, res) => {
  const targetUser = await User.findById(req.params.id);
  if (!targetUser) {
    throw new AppError('User not found.', 404);
  }

  const { role, isActive, name, phone } = req.body;

  if (targetUser._id.equals(req.user._id)) {
    if (role && role !== targetUser.role) {
      throw new AppError('You cannot change your own admin role.', 400);
    }
    if (isActive === false) {
      throw new AppError('You cannot deactivate your own active admin account.', 400);
    }
  }

  if (role !== undefined) {
    if (!['customer', 'admin'].includes(role)) {
      throw new AppError('Role must be either "customer" or "admin".', 400);
    }
    targetUser.role = role;
  }

  if (isActive !== undefined) {
    targetUser.isActive = Boolean(isActive);
  }
  if (name !== undefined) targetUser.name = name;
  if (phone !== undefined) targetUser.phone = phone;

  await targetUser.save();

  res.status(200).json({
    success: true,
    message: 'User account updated.',
    user: targetUser,
  });
});

export const deleteAdminUser = asyncHandler(async (req, res) => {
  const targetUser = await User.findById(req.params.id);
  if (!targetUser) {
    throw new AppError('User not found.', 404);
  }

  if (targetUser._id.equals(req.user._id)) {
    throw new AppError('You cannot delete your own account.', 400);
  }

  await targetUser.deleteOne();

  res.status(200).json({
    success: true,
    message: 'User deleted successfully.',
  });
});
