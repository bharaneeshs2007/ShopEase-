import { Link } from 'react-router-dom';
import { X, ShoppingBag, Plus, Minus, Trash2, ArrowRight, Truck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatPrice, getAssetUrl } from '../../utils/formatters';

export default function CartDrawer() {
  const {
    cart,
    cartLoading,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
  } = useStore();

  if (!cartDrawerOpen) return null;

  const { items = [], summary = {} } = cart;
  const freeShippingProgress = Math.min(
    100,
    Math.round(((summary.subtotal || 0) / (summary.freeShippingThreshold || 999)) * 100)
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        onClick={() => setCartDrawerOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={20} className="text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Your Cart <span className="text-slate-400 font-medium">({summary.itemCount || 0})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close cart"
          >
            <X size={20} />
          </button>
        </div>

        {/* Free Shipping Progress */}
        {items.length > 0 && (
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700 mb-1.5">
              <Truck size={15} className="text-indigo-600 shrink-0" />
              {summary.amountToFreeShipping > 0 ? (
                <span>
                  Add <strong>{formatPrice(summary.amountToFreeShipping)}</strong> more for{' '}
                  <span className="text-indigo-600 font-semibold">FREE Shipping</span>
                </span>
              ) : (
                <span className="text-emerald-700 font-semibold">
                  You unlocked FREE Express Shipping!
                </span>
              )}
            </div>
            <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
                <ShoppingBag size={28} />
              </div>
              <h3 className="text-base font-semibold text-slate-900 mb-1">Your cart is empty</h3>
              <p className="text-sm text-slate-500 max-w-xs mb-6">
                Explore curated tech, apparel, and home essentials to get started.
              </p>
              <Link
                to="/shop"
                onClick={() => setCartDrawerOpen(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
              >
                Browse Products
                <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            items.map(({ product, quantity, lineTotal }) => (
              <div
                key={product._id}
                className="flex gap-3.5 p-3 rounded-2xl border border-slate-200/80 bg-white"
              >
                <Link
                  to={`/product/${product.slug}`}
                  onClick={() => setCartDrawerOpen(false)}
                  className="w-20 h-20 rounded-xl bg-slate-50 overflow-hidden shrink-0"
                >
                  <img
                    src={getAssetUrl(product.images?.[0]?.url)}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${product.slug}`}
                      onClick={() => setCartDrawerOpen(false)}
                      className="text-sm font-semibold text-slate-900 hover:text-indigo-600 line-clamp-2"
                    >
                      {product.name}
                    </Link>
                    <button
                      type="button"
                      disabled={cartLoading}
                      onClick={() => removeFromCart(product._id)}
                      className="text-slate-400 hover:text-rose-600 p-1 shrink-0"
                      aria-label="Remove item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {formatPrice(product.price)} each
                  </p>

                  <div className="mt-auto pt-2 flex items-center justify-between">
                    <div className="inline-flex items-center border border-slate-200 rounded-lg">
                      <button
                        type="button"
                        disabled={cartLoading}
                        onClick={() => updateCartQuantity(product._id, quantity - 1)}
                        className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="px-2.5 text-xs font-semibold tabular-nums">{quantity}</span>
                      <button
                        type="button"
                        disabled={cartLoading || quantity >= product.stock}
                        onClick={() => updateCartQuantity(product._id, quantity + 1)}
                        className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatPrice(lineTotal)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-slate-50/70 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {formatPrice(summary.subtotal)}
                </span>
              </div>
              {summary.discountSavings > 0 && (
                <div className="flex justify-between text-emerald-700 text-xs font-medium">
                  <span>Discount Savings</span>
                  <span className="tabular-nums">-{formatPrice(summary.discountSavings)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-500 text-xs">
                <span>Estimated Shipping</span>
                <span>{summary.shippingPrice === 0 ? 'FREE' : formatPrice(summary.shippingPrice)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link
                to="/cart"
                onClick={() => setCartDrawerOpen(false)}
                className="py-2.5 px-4 rounded-xl text-center text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={() => setCartDrawerOpen(false)}
                className="py-2.5 px-4 rounded-xl text-center text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm shadow-indigo-600/20 transition-colors"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
