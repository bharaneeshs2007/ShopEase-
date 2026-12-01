import mongoose from 'mongoose';
import { slugify } from '../utils/slugify.js';

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [140, 'Product name cannot exceed 140 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      default: '',
      maxlength: [240, 'Short description cannot exceed 240 characters'],
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      maxlength: [4000, 'Description cannot exceed 4000 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative'],
    },
    originalPrice: {
      type: Number,
      min: [0, 'Original price cannot be negative'],
      default: null,
    },
    discountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 99,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
      index: true,
    },
    brand: {
      type: String,
      trim: true,
      default: 'ShopEase',
      maxlength: 80,
    },
    sku: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
    },
    images: {
      type: [
        {
          url: { type: String, required: true, trim: true },
          alt: { type: String, trim: true, default: '' },
        },
      ],
      default: [],
    },
    stock: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    specifications: {
      type: [
        {
          key: { type: String, trim: true, required: true },
          value: { type: String, trim: true, required: true },
        },
      ],
      default: [],
    },
    tags: {
      type: [String],
      default: [],
    },
    ratingsAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    reviews: {
      type: [reviewSchema],
      default: [],
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    soldCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

productSchema.index({ name: 'text', description: 'text', brand: 'text', tags: 'text' });
productSchema.index({ price: 1, ratingsAverage: -1, createdAt: -1 });

productSchema.pre('validate', function normalizeProduct(next) {
  if (this.name && !this.slug) {
    this.slug = slugify(this.name);
  }

  if (this.originalPrice && this.originalPrice > this.price) {
    this.discountPercent = Math.round(
      ((this.originalPrice - this.price) / this.originalPrice) * 100
    );
  } else {
    this.discountPercent = 0;
    if (this.originalPrice !== null && this.originalPrice <= this.price) {
      this.originalPrice = null;
    }
  }

  next();
});

productSchema.methods.recalculateRatings = function recalculateRatings() {
  if (!this.reviews || this.reviews.length === 0) {
    this.ratingsCount = 0;
    this.ratingsAverage = 0;
    return;
  }
  const total = this.reviews.reduce((sum, rev) => sum + Number(rev.rating || 0), 0);
  this.ratingsCount = this.reviews.length;
  this.ratingsAverage = Math.round((total / this.reviews.length) * 10) / 10;
};

const Product = mongoose.model('Product', productSchema);
export default Product;
