import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';
import { AppError } from '../middleware/errorHandler.js';
import { uploadedFileToUrl } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';

function parseJsonField(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function normalizeImagesInput(req) {
  const images = [];

  // Existing/JSON image entries passed in body
  const parsedExisting = parseJsonField(req.body.existingImages ?? req.body.images, null);
  if (Array.isArray(parsedExisting)) {
    for (const img of parsedExisting) {
      if (typeof img === 'string' && img.trim()) {
        images.push({ url: img.trim(), alt: req.body.name || 'Product image' });
      } else if (img && typeof img.url === 'string' && img.url.trim()) {
        images.push({ url: img.url.trim(), alt: img.alt || req.body.name || 'Product image' });
      }
    }
  } else if (typeof req.body.imageUrl === 'string' && req.body.imageUrl.trim()) {
    images.push({ url: req.body.imageUrl.trim(), alt: req.body.name || 'Product image' });
  }

  // Uploaded files from Multer
  if (Array.isArray(req.files) && req.files.length > 0) {
    for (const file of req.files) {
      images.push({
        url: uploadedFileToUrl(file, 'products'),
        alt: req.body.name || file.originalname,
      });
    }
  }

  return images;
}

async function generateUniqueSlug(name, excludeId = null) {
  const base = slugify(name) || 'product';
  let candidate = base;
  let counter = 1;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const existing = await Product.findOne(query).select('_id').lean();
    if (!existing) return candidate;
    counter += 1;
    candidate = `${base}-${counter}`;
  }
}

export const getProducts = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    minPrice,
    maxPrice,
    minRating,
    featured,
    inStock,
    discount,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { isActive: true };

  if (category && category !== 'all') {
    if (mongoose.Types.ObjectId.isValid(category)) {
      filter.category = new mongoose.Types.ObjectId(category);
    } else {
      const catDoc = await Category.findOne({ slug: String(category).toLowerCase() }).select('_id').lean();
      if (!catDoc) {
        return res.status(200).json({
          success: true,
          products: [],
          pagination: { page: 1, limit: Number(limit), total: 0, pages: 0 },
        });
      }
      filter.category = catDoc._id;
    }
  }

  if (search && String(search).trim()) {
    const q = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(q, 'i');
    filter.$or = [
      { name: regex },
      { shortDescription: regex },
      { description: regex },
      { brand: regex },
      { tags: regex },
    ];
  }

  if (minPrice !== undefined && minPrice !== '') {
    filter.price = { ...filter.price, $gte: Math.max(0, Number(minPrice)) };
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    filter.price = { ...filter.price, $lte: Math.max(0, Number(maxPrice)) };
  }
  if (minRating !== undefined && minRating !== '') {
    filter.ratingsAverage = { $gte: Number(minRating) };
  }
  if (featured === 'true') {
    filter.isFeatured = true;
  }
  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
  }
  if (discount === 'true') {
    filter.discountPercent = { $gt: 0 };
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { price: 1, createdAt: -1 },
    price_desc: { price: -1, createdAt: -1 },
    rating: { ratingsAverage: -1, ratingsCount: -1 },
    popular: { soldCount: -1, ratingsCount: -1 },
    discount: { discountPercent: -1, createdAt: -1 },
  };
  const sortBy = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total, priceStats] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .select('-reviews')
      .sort(sortBy)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
    Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' },
        },
      },
    ]),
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
    priceBounds: priceStats[0]
      ? { min: Math.floor(priceStats[0].minPrice), max: Math.ceil(priceStats[0].maxPrice) }
      : { min: 0, max: 1000 },
  });
});

export const getProductByIdOrSlug = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.Types.ObjectId.isValid(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const product = await Product.findOne(query)
    .populate('category', 'name slug')
    .lean();

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const relatedProducts = await Product.find({
    category: product.category?._id || product.category,
    _id: { $ne: product._id },
    isActive: true,
  })
    .populate('category', 'name slug')
    .select('-reviews')
    .limit(4)
    .lean();

  res.status(200).json({
    success: true,
    product,
    relatedProducts,
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    shortDescription,
    description,
    price,
    originalPrice,
    category,
    brand,
    sku,
    stock,
    specifications,
    tags,
    isFeatured,
    isActive,
  } = req.body;

  const categoryDoc = await Category.findById(category);
  if (!categoryDoc) {
    throw new AppError('Selected category does not exist.', 400);
  }

  const images = normalizeImagesInput(req);
  const parsedSpecs = parseJsonField(specifications, []);
  const parsedTags = parseJsonField(tags, []);
  const slug = await generateUniqueSlug(name);

  const product = await Product.create({
    name,
    slug,
    shortDescription: shortDescription || '',
    description,
    price: Number(price),
    originalPrice:
      originalPrice !== undefined && originalPrice !== '' && originalPrice !== null
        ? Number(originalPrice)
        : null,
    category: categoryDoc._id,
    brand: brand || 'ShopEase',
    sku: sku ? String(sku).trim().toUpperCase() : undefined,
    images,
    stock: Number(stock ?? 0),
    specifications: Array.isArray(parsedSpecs)
      ? parsedSpecs.filter((s) => s?.key && s?.value)
      : [],
    tags: Array.isArray(parsedTags)
      ? parsedTags.map((t) => String(t).trim()).filter(Boolean)
      : typeof tags === 'string'
        ? tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
    isFeatured: isFeatured === true || isFeatured === 'true',
    isActive: isActive !== undefined ? isActive === true || isActive === 'true' : true,
  });

  await product.populate('category', 'name slug');

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    product,
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const {
    name,
    shortDescription,
    description,
    price,
    originalPrice,
    category,
    brand,
    sku,
    stock,
    specifications,
    tags,
    isFeatured,
    isActive,
  } = req.body;

  if (category !== undefined) {
    const categoryDoc = await Category.findById(category);
    if (!categoryDoc) {
      throw new AppError('Selected category does not exist.', 400);
    }
    product.category = categoryDoc._id;
  }

  if (name !== undefined && name !== product.name) {
    product.name = name;
    product.slug = await generateUniqueSlug(name, product._id);
  }
  if (shortDescription !== undefined) product.shortDescription = shortDescription;
  if (description !== undefined) product.description = description;
  if (price !== undefined) product.price = Number(price);
  if (originalPrice !== undefined) {
    product.originalPrice =
      originalPrice === '' || originalPrice === null ? null : Number(originalPrice);
  }
  if (brand !== undefined) product.brand = brand;
  if (sku !== undefined) product.sku = sku ? String(sku).trim().toUpperCase() : undefined;
  if (stock !== undefined) product.stock = Number(stock);
  if (isFeatured !== undefined) {
    product.isFeatured = isFeatured === true || isFeatured === 'true';
  }
  if (isActive !== undefined) {
    product.isActive = isActive === true || isActive === 'true';
  }

  if (specifications !== undefined) {
    const parsedSpecs = parseJsonField(specifications, []);
    if (Array.isArray(parsedSpecs)) {
      product.specifications = parsedSpecs.filter((s) => s?.key && s?.value);
    }
  }

  if (tags !== undefined) {
    const parsedTags = parseJsonField(tags, null);
    if (Array.isArray(parsedTags)) {
      product.tags = parsedTags.map((t) => String(t).trim()).filter(Boolean);
    } else if (typeof tags === 'string') {
      product.tags = tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
    }
  }

  const hasImageUpdate =
    req.body.existingImages !== undefined ||
    req.body.images !== undefined ||
    req.body.imageUrl !== undefined ||
    (Array.isArray(req.files) && req.files.length > 0);

  if (hasImageUpdate) {
    product.images = normalizeImagesInput(req);
  }

  await product.save();
  await product.populate('category', 'name slug');

  res.status(200).json({
    success: true,
    message: 'Product updated successfully.',
    product,
  });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  await Promise.all([
    Cart.updateMany({}, { $pull: { items: { product: product._id } } }),
    Wishlist.updateMany({}, { $pull: { products: product._id } }),
    product.deleteOne(),
  ]);

  res.status(200).json({
    success: true,
    message: 'Product deleted successfully.',
  });
});

export const upsertProductReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const product = await Product.findById(req.params.id).populate('category', 'name slug');

  if (!product || !product.isActive) {
    throw new AppError('Product not found.', 404);
  }

  const existingReview = product.reviews.find((r) => r.user.equals(req.user._id));
  if (existingReview) {
    existingReview.rating = Number(rating);
    existingReview.comment = comment;
    existingReview.name = req.user.name;
  } else {
    product.reviews.unshift({
      user: req.user._id,
      name: req.user.name,
      rating: Number(rating),
      comment,
    });
  }

  product.recalculateRatings();
  await product.save();

  res.status(201).json({
    success: true,
    message: existingReview ? 'Review updated successfully.' : 'Review submitted successfully.',
    product,
  });
});
