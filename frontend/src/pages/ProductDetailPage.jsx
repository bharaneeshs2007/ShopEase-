import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Heart,
  ShoppingBag,
  Zap,
  Plus,
  Minus,
  CheckCircle2,
  Truck,
  ShieldCheck,
  Star,
  Loader2,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { productsAPI } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatDate, formatPrice, getAssetUrl } from '../utils/formatters';
import StarRating from '../components/common/StarRating';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ProductCard from '../components/shop/ProductCard';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { addToCart, toggleWishlist, isInWishlist } = useStore();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadProduct() {
      setLoading(true);
      try {
        const data = await productsAPI.getOne(slug);
        if (!active) return;
        setProduct(data.product);
        setRelated(data.relatedProducts || []);
        setSelectedImage(0);
        setQuantity(1);
      } catch {
        if (active) setProduct(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProduct();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading product details..." />;
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Product Not Found</h1>
        <p className="text-slate-500 mb-6">
          This product may have been removed or is no longer available.
        </p>
        <Link
          to="/shop"
          className="inline-flex px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const inWishlist = isInWishlist(product._id);
  const outOfStock = product.stock <= 0;
  const images = product.images?.length ? product.images : [{ url: '', alt: product.name }];
  const activeImg = getAssetUrl(images[selectedImage]?.url);
  const savings =
    product.originalPrice && product.originalPrice > product.price
      ? product.originalPrice - product.price
      : 0;

  const ensureAuth = (actionText) => {
    toast(`Please sign in to ${actionText}.`, { icon: '🔐' });
    navigate('/login', { state: { from: location } });
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated) return ensureAuth('add items to your cart');
    setAdding(true);
    await addToCart(product._id, quantity, { openDrawer: true });
    setAdding(false);
  };

  const handleBuyNow = async () => {
    if (!isAuthenticated) return ensureAuth('proceed to checkout');
    setAdding(true);
    const ok = await addToCart(product._id, quantity, { openDrawer: false });
    setAdding(false);
    if (ok) navigate('/checkout');
  };

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) return ensureAuth('save items to your wishlist');
    await toggleWishlist(product._id);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) return ensureAuth('write a product review');
    if (reviewComment.trim().length < 3) {
      toast.error('Please enter at least 3 characters for your review.');
      return;
    }

    setSubmittingReview(true);
    try {
      const data = await productsAPI.addReview(product._id, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setProduct(data.product);
      setReviewComment('');
      toast.success(data.message || 'Review submitted!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-6 flex-wrap">
        <Link to="/" className="hover:text-indigo-600">
          Home
        </Link>
        <ChevronRight size={14} />
        <Link to="/shop" className="hover:text-indigo-600">
          Shop
        </Link>
        {product.category && (
          <>
            <ChevronRight size={14} />
            <Link to={`/shop?category=${product.category.slug}`} className="hover:text-indigo-600">
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight size={14} />
        <span className="text-slate-900 truncate">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-square rounded-3xl bg-white border border-slate-200/80 overflow-hidden p-6">
            {activeImg ? (
              <img src={activeImg} alt={product.name} className="w-full h-full object-contain" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400">
                No Image Available
              </div>
            )}
            {product.discountPercent > 0 && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold bg-rose-600 text-white shadow-sm">
                Save {product.discountPercent}%
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`w-20 h-20 rounded-2xl overflow-hidden border-2 shrink-0 bg-slate-50 transition-all ${
                    selectedImage === idx
                      ? 'border-indigo-600 ring-2 ring-indigo-600/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <img
                    src={getAssetUrl(img.url)}
                    alt={img.alt || product.name}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Purchase Actions */}
        <div className="lg:col-span-6 flex flex-col">
          <div className="flex items-center gap-2.5 mb-2">
            <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold uppercase tracking-wider">
              {product.brand}
            </span>
            {product.sku && <span className="text-xs text-slate-400">SKU: {product.sku}</span>}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight mb-3">
            {product.name}
          </h1>

          <div className="flex items-center gap-4 mb-5">
            <StarRating rating={product.ratingsAverage} count={product.ratingsCount} size={16} />
            <span className="text-slate-300">|</span>
            {outOfStock ? (
              <span className="text-xs font-bold text-rose-600">Out of Stock</span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 size={14} /> In Stock ({product.stock} available)
              </span>
            )}
          </div>

          {/* Pricing */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 mb-5">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-extrabold text-slate-900 tabular-nums">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <>
                  <span className="text-lg text-slate-400 line-through tabular-nums">
                    {formatPrice(product.originalPrice)}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                    You save {formatPrice(savings)}
                  </span>
                </>
              )}
            </div>
          </div>

          <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-6">
            {product.shortDescription || product.description}
          </p>

          {/* Quantity & Actions */}
          <div className="space-y-3 mb-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center border border-slate-300 rounded-xl bg-white">
                <button
                  type="button"
                  disabled={quantity <= 1 || outOfStock}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-3 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  <Minus size={16} />
                </button>
                <span className="w-12 text-center text-sm font-bold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  disabled={quantity >= product.stock || outOfStock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="p-3 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock || adding}
                onClick={handleAddToCart}
                className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl text-sm font-semibold bg-slate-900 text-white hover:bg-indigo-600 disabled:bg-slate-200 disabled:text-slate-400 transition-colors shadow-sm"
              >
                {adding ? <Loader2 size={17} className="animate-spin" /> : <ShoppingBag size={17} />}
                <span>{outOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleWishlist}
                className={`p-3.5 rounded-xl border transition-colors ${
                  inWishlist
                    ? 'border-rose-200 bg-rose-50 text-rose-600'
                    : 'border-slate-300 bg-white text-slate-600 hover:text-rose-600 hover:border-rose-200'
                }`}
                aria-label="Toggle wishlist"
                title={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
              >
                <Heart size={20} className={inWishlist ? 'fill-rose-500' : ''} />
              </button>
            </div>

            {!outOfStock && (
              <button
                type="button"
                disabled={adding}
                onClick={handleBuyNow}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition-all"
              >
                <Zap size={17} />
                Buy Now
              </button>
            )}
          </div>

          {/* Delivery & Guarantee */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <Truck size={18} className="text-indigo-600 shrink-0" />
              <span>Free shipping on orders ₹999+ (₹99 flat otherwise)</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <ShieldCheck size={18} className="text-indigo-600 shrink-0" />
              <span>Cash on Delivery &amp; Demo Payment supported</span>
            </div>
          </div>
        </div>
      </div>

      {/* Description & Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-14 pt-10 border-t border-slate-200">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Product Overview</h2>
          <p className="text-slate-600 leading-relaxed whitespace-pre-line">
            {product.description}
          </p>
        </div>

        <div className="lg:col-span-5">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Specifications</h2>
          {product.specifications?.length > 0 ? (
            <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-200">
              {product.specifications.map((spec, idx) => (
                <div key={idx} className="grid grid-cols-2 px-4 py-3 text-sm bg-white">
                  <span className="font-medium text-slate-500">{spec.key}</span>
                  <span className="font-semibold text-slate-900 text-right">{spec.value}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Standard manufacturer specifications apply.</p>
          )}
        </div>
      </div>

      {/* Customer Reviews */}
      <section className="mt-14 pt-10 border-t border-slate-200">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5">
            <h2 className="text-xl font-bold text-slate-900 mb-2">Customer Reviews</h2>
            <div className="flex items-center gap-3 mb-6">
              <span className="text-4xl font-extrabold text-slate-900 tabular-nums">
                {Number(product.ratingsAverage || 0).toFixed(1)}
              </span>
              <div>
                <StarRating rating={product.ratingsAverage} showValue={false} size={18} />
                <p className="text-xs text-slate-500 mt-1">
                  Based on {product.ratingsCount} review{product.ratingsCount === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            {/* Write a Review Form */}
            <form
              onSubmit={handleReviewSubmit}
              className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4"
            >
              <h3 className="text-sm font-bold text-slate-900">Share Your Experience</h3>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Your Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 focus:outline-none"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        size={22}
                        className={
                          star <= reviewRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-white text-slate-300'
                        }
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Review Comment
                </label>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="What did you like about this product?"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-slate-900 text-white hover:bg-indigo-600 disabled:opacity-50 transition-colors"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {product.reviews?.length > 0 ? (
              product.reviews.map((rev, idx) => (
                <div
                  key={rev._id || idx}
                  className="p-5 rounded-2xl border border-slate-200 bg-white space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{rev.name}</span>
                    <span className="text-xs text-slate-400">{formatDate(rev.createdAt)}</span>
                  </div>
                  <StarRating rating={rev.rating} showValue={false} size={14} />
                  <p className="text-sm text-slate-600 leading-relaxed pt-1">{rev.comment}</p>
                </div>
              ))
            ) : (
              <div className="p-8 rounded-2xl border border-dashed border-slate-200 text-center text-sm text-slate-500">
                No reviews yet. Be the first to review this product!
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-14 pt-10 border-t border-slate-200">
          <h2 className="text-2xl font-extrabold text-slate-900 mb-6">You Might Also Like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
