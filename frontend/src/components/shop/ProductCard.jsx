import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart, ShoppingBag, Zap, Plus, Minus, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import StarRating from '../common/StarRating';
import { formatPrice, getAssetUrl } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';

export default function ProductCard({ product }) {
  const { isAuthenticated } = useAuth();
  const { addToCart, updateCartQuantity, getCartQuantity, toggleWishlist, isInWishlist } =
    useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [busyCart, setBusyCart] = useState(false);
  const [busyBuy, setBusyBuy] = useState(false);

  const inWishlist = isInWishlist(product._id);
  const cartQty = getCartQuantity(product._id);
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;
  const imageUrl = getAssetUrl(product.images?.[0]?.url);
  const busy = busyCart || busyBuy;

  const requireLogin = (actionLabel) => {
    toast(`Please sign in to ${actionLabel}.`, { icon: '🔐' });
    navigate('/login', { state: { from: location } });
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) return requireLogin('add items to your cart');
    if (outOfStock || busy) return;

    setBusyCart(true);
    await addToCart(product._id, 1);
    setBusyCart(false);
  };

  const handleBuyNow = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) return requireLogin('buy items now');
    if (outOfStock || busy) return;

    setBusyBuy(true);
    if (cartQty === 0) {
      const ok = await addToCart(product._id, 1, { openDrawer: false });
      if (!ok) {
        setBusyBuy(false);
        return;
      }
    }
    setBusyBuy(false);
    navigate('/checkout');
  };

  const handleStepQty = async (e, nextQty) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusyCart(true);
    await updateCartQuantity(product._id, nextQty);
    setBusyCart(false);
  };

  const handleToggleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) return requireLogin('save items to your wishlist');
    await toggleWishlist(product._id);
  };

  return (
    <div className="group bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col hover:border-slate-300 hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300">
      {/* Image Area */}
      <Link
        to={`/product/${product.slug}`}
        className="relative aspect-square bg-white border-b border-slate-100 overflow-hidden block p-3"
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-300 text-sm">
            No Image
          </div>
        )}

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.discountPercent > 0 && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-rose-600 text-white shadow-sm">
              -{product.discountPercent}% OFF
            </span>
          )}
          {outOfStock ? (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-900/85 text-white">
              Out of Stock
            </span>
          ) : lowStock ? (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500 text-white shadow-sm">
              Only {product.stock} left
            </span>
          ) : null}
        </div>

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-all shadow-sm ${
            inWishlist
              ? 'bg-rose-50 text-rose-600 border border-rose-200'
              : 'bg-white/90 text-slate-500 hover:text-rose-600 hover:bg-white border border-slate-200/60'
          }`}
        >
          <Heart size={17} className={inWishlist ? 'fill-rose-500' : ''} />
        </button>
      </Link>

      {/* Details */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 truncate">
            {product.category?.name || product.brand}
          </span>
          <span className="text-[11px] text-slate-400 truncate">{product.brand}</span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="font-semibold text-slate-900 text-sm sm:text-[15px] leading-snug line-clamp-2 hover:text-indigo-600 transition-colors mb-2 min-h-[40px]"
        >
          {product.name}
        </Link>

        <div className="mb-3">
          <StarRating rating={product.ratingsAverage} count={product.ratingsCount} size={13} />
        </div>

        {/* Price Row */}
        <div className="mt-auto pt-3 border-t border-slate-100 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-slate-400 line-through tabular-nums">
                  {formatPrice(product.originalPrice)}
                </span>
              )}
            </div>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-[11px] font-semibold text-emerald-700">
                Save {formatPrice(product.originalPrice - product.price)}
              </span>
            )}
          </div>

          {/* Add to Cart + Buy Now Actions */}
          <div className="grid grid-cols-2 gap-2">
            {cartQty > 0 ? (
              <div className="inline-flex items-center justify-between border border-indigo-200 bg-indigo-50/70 rounded-xl overflow-hidden px-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={(e) => handleStepQty(e, cartQty - 1)}
                  className="p-2 text-indigo-700 hover:bg-indigo-100 rounded-lg disabled:opacity-50"
                  aria-label="Decrease quantity"
                >
                  <Minus size={14} />
                </button>
                <span className="text-xs font-bold text-indigo-900 tabular-nums">{cartQty}</span>
                <button
                  type="button"
                  disabled={busy || cartQty >= product.stock}
                  onClick={(e) => handleStepQty(e, cartQty + 1)}
                  className="p-2 text-indigo-700 hover:bg-indigo-100 rounded-lg disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={outOfStock || busy}
                onClick={handleAddToCart}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:border-slate-900 hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:cursor-not-allowed transition-colors"
              >
                {busyCart ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <ShoppingBag size={14} />
                )}
                <span>{outOfStock ? 'Sold Out' : 'Add to Cart'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={outOfStock || busy}
              onClick={handleBuyNow}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed shadow-xs shadow-indigo-600/20 transition-colors"
            >
              {busyBuy ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
              <span>Buy Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
