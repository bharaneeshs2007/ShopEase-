import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Truck,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice, getAssetUrl } from '../utils/formatters';

export default function CartPage() {
  const { cart, cartLoading, updateCartQuantity, removeFromCart, clearCart } = useStore();
  const { items = [], summary = {} } = cart;

  const freeShippingProgress = Math.min(
    100,
    Math.round(((summary.subtotal || 0) / (summary.freeShippingThreshold || 999)) * 100)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Shopping Cart</h1>
          <p className="text-sm text-slate-500 mt-1">
            {summary.itemCount || 0} item{summary.itemCount === 1 ? '' : 's'} synced to your
            account
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            disabled={cartLoading}
            onClick={clearCart}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 px-3 py-2 rounded-xl hover:bg-rose-50 transition-colors"
          >
            Clear Cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-3xl p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 mx-auto mb-4 shadow-xs">
            <ShoppingBag size={28} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Your shopping cart is empty</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            Add products to your cart and they will stay saved in your account across devices.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
          >
            Start Shopping <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Items Column */}
          <div className="lg:col-span-8 space-y-4">
            {/* Free Shipping Banner */}
            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-800 mb-2">
                <Truck size={17} className="text-indigo-600" />
                {summary.amountToFreeShipping > 0 ? (
                  <span>
                    Add <strong>{formatPrice(summary.amountToFreeShipping)}</strong> more to unlock{' '}
                    <span className="text-indigo-700 font-bold">FREE Express Shipping</span>
                  </span>
                ) : (
                  <span className="text-emerald-700 font-semibold">
                    Congrats! Your order qualifies for FREE Express Shipping.
                  </span>
                )}
              </div>
              <div className="h-2 bg-white rounded-full overflow-hidden border border-indigo-100">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>

            {items.map(({ product, quantity, inStock, lineTotal }) => (
              <div
                key={product._id}
                className="flex flex-col sm:flex-row gap-4 p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white"
              >
                <Link
                  to={`/product/${product.slug}`}
                  className="w-full sm:w-28 h-40 sm:h-28 rounded-xl bg-slate-50 overflow-hidden shrink-0"
                >
                  <img
                    src={getAssetUrl(product.images?.[0]?.url)}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                        {product.category?.name || product.brand}
                      </p>
                      <Link
                        to={`/product/${product.slug}`}
                        className="text-base font-bold text-slate-900 hover:text-indigo-600 line-clamp-2"
                      >
                        {product.name}
                      </Link>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-sm font-semibold text-slate-800 tabular-nums">
                          {formatPrice(product.price)}
                        </span>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <span className="text-xs text-slate-400 line-through tabular-nums">
                            {formatPrice(product.originalPrice)}
                          </span>
                        )}
                      </div>
                      {!inStock && (
                        <p className="text-xs font-semibold text-rose-600 mt-1">
                          Currently out of stock
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={cartLoading}
                      onClick={() => removeFromCart(product._id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      aria-label={`Remove ${product.name}`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-4 mt-3 border-t border-slate-100">
                    <div className="inline-flex items-center border border-slate-200 rounded-xl bg-slate-50/50">
                      <button
                        type="button"
                        disabled={cartLoading}
                        onClick={() => updateCartQuantity(product._id, quantity - 1)}
                        className="p-2 text-slate-600 hover:bg-white rounded-l-xl disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={15} />
                      </button>
                      <span className="w-10 text-center text-sm font-bold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        disabled={cartLoading || quantity >= product.stock}
                        onClick={() => updateCartQuantity(product._id, quantity + 1)}
                        className="p-2 text-slate-600 hover:bg-white rounded-r-xl disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus size={15} />
                      </button>
                    </div>

                    <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                      {formatPrice(lineTotal)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary Sidebar */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
              <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Items ({summary.itemCount})</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatPrice(summary.subtotal)}
                  </span>
                </div>

                {summary.discountSavings > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Tag size={14} /> Product Discounts
                    </span>
                    <span className="tabular-nums">-{formatPrice(summary.discountSavings)}</span>
                  </div>
                )}

                <div className="flex justify-between text-slate-600">
                  <span>Shipping</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {summary.shippingPrice === 0 ? (
                      <span className="text-emerald-600">FREE</span>
                    ) : (
                      formatPrice(summary.shippingPrice)
                    )}
                  </span>
                </div>

                <div className="flex justify-between text-slate-600">
                  <span>Estimated Tax (8%)</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatPrice(summary.taxPrice)}
                  </span>
                </div>

                <div className="border-t border-slate-200 pt-3 flex justify-between items-baseline">
                  <span className="text-base font-bold text-slate-900">Total</span>
                  <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                    {formatPrice(summary.totalPrice)}
                  </span>
                </div>
              </div>

              <Link
                to="/checkout"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition-all"
              >
                Proceed to Checkout <ArrowRight size={17} />
              </Link>

              <div className="flex items-center justify-center gap-2 text-xs text-slate-500 pt-1">
                <ShieldCheck size={15} className="text-emerald-600" />
                <span>Persistent MongoDB cart &amp; safe demo checkout</span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
