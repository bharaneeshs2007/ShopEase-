import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingBag, Zap, Trash2, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice, getAssetUrl } from '../utils/formatters';
import StarRating from '../components/common/StarRating';

export default function WishlistPage() {
  const { wishlist, moveWishlistToCart, toggleWishlist, cartLoading } = useStore();
  const navigate = useNavigate();

  const handleBuyNow = async (productId) => {
    const ok = await moveWishlistToCart(productId);
    if (ok) navigate('/checkout');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="pb-6 border-b border-slate-200 mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Saved Wishlist</h1>
        <p className="text-sm text-slate-500 mt-1">
          {wishlist.length} saved product{wishlist.length === 1 ? '' : 's'}
        </p>
      </div>

      {wishlist.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-3xl p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-rose-400 mx-auto mb-4">
            <Heart size={28} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Your wishlist is empty</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            Tap the heart icon on any product to bookmark favorites for later.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
          >
            Explore Products <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlist.map((product) => (
            <div
              key={product._id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:shadow-lg transition-all"
            >
              <Link
                to={`/product/${product.slug}`}
                className="relative aspect-square bg-white border-b border-slate-100 block overflow-hidden p-3"
              >
                <img
                  src={getAssetUrl(product.images?.[0]?.url)}
                  alt={product.name}
                  className="w-full h-full object-contain"
                />
                {product.discountPercent > 0 && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-600 text-white">
                    -{product.discountPercent}%
                  </span>
                )}
              </Link>

              <div className="p-4 flex-1 flex flex-col">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                  {product.category?.name || product.brand}
                </span>
                <Link
                  to={`/product/${product.slug}`}
                  className="text-sm font-bold text-slate-900 hover:text-indigo-600 line-clamp-2 mt-1 mb-2"
                >
                  {product.name}
                </Link>
                <StarRating rating={product.ratingsAverage} count={product.ratingsCount} size={13} />

                <div className="flex items-baseline gap-2 mt-3 mb-4">
                  <span className="text-lg font-bold text-slate-900 tabular-nums">
                    {formatPrice(product.price)}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-xs text-slate-400 line-through tabular-nums">
                      {formatPrice(product.originalPrice)}
                    </span>
                  )}
                </div>

                <div className="mt-auto space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={cartLoading || product.stock <= 0}
                      onClick={() => moveWishlistToCart(product._id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 transition-colors"
                    >
                      <ShoppingBag size={14} />
                      {product.stock <= 0 ? 'Out of Stock' : 'Move to Cart'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product._id)}
                      className="p-2.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200"
                      aria-label="Remove from wishlist"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={cartLoading || product.stock <= 0}
                    onClick={() => handleBuyNow(product._id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 transition-colors"
                  >
                    <Zap size={14} /> Buy Now
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
