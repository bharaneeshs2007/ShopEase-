import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { AppError } from '../middleware/errorHandler.js';
import { uploadedFileToUrl } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';

export const getCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === 'true';
  const filter = includeInactive ? {} : { isActive: true };

  const [categories, productCounts] = await Promise.all([
    Category.find(filter).sort({ displayOrder: 1, name: 1 }).lean(),
    Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(productCounts.map((item) => [String(item._id), item.count]));
  const enriched = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(String(cat._id)) || 0,
  }));

  res.status(200).json({
    success: true,
    categories: enriched,
  });
});

export const getCategoryByIdOrSlug = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.Types.ObjectId.isValid(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const category = await Category.findOne(query).lean();
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  const productCount = await Product.countDocuments({ category: category._id, isActive: true });

  res.status(200).json({
    success: true,
    category: { ...category, productCount },
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, image, isActive, displayOrder } = req.body;

  const slug = slugify(name);
  const existing = await Category.findOne({ $or: [{ name: name.trim() }, { slug }] });
  if (existing) {
    throw new AppError('A category with this name already exists.', 409);
  }

  let imagePath = image || '';
  if (req.file) {
    imagePath = uploadedFileToUrl(req.file, 'categories');
  }

  const category = await Category.create({
    name,
    slug,
    description: description || '',
    image: imagePath,
    isActive: isActive !== undefined ? isActive === true || isActive === 'true' : true,
    displayOrder: displayOrder !== undefined ? Number(displayOrder) : 0,
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    category,
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  const { name, description, image, isActive, displayOrder } = req.body;

  if (name !== undefined) {
    const newSlug = slugify(name);
    const conflict = await Category.findOne({
      _id: { $ne: category._id },
      $or: [{ name: name.trim() }, { slug: newSlug }],
    });
    if (conflict) {
      throw new AppError('Another category with this name already exists.', 409);
    }
    category.name = name;
    category.slug = newSlug;
  }

  if (description !== undefined) category.description = description;
  if (isActive !== undefined) {
    category.isActive = isActive === true || isActive === 'true';
  }
  if (displayOrder !== undefined) category.displayOrder = Number(displayOrder);
  if (req.file) {
    category.image = uploadedFileToUrl(req.file, 'categories');
  } else if (image !== undefined) {
    category.image = image;
  }

  await category.save();

  res.status(200).json({
    success: true,
    message: 'Category updated successfully.',
    category,
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  const attachedProducts = await Product.countDocuments({ category: category._id });
  if (attachedProducts > 0) {
    throw new AppError(
      `Cannot delete category with ${attachedProducts} assigned product(s). Reassign or remove those products first.`,
      400
    );
  }

  await category.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Category deleted successfully.',
  });
});
