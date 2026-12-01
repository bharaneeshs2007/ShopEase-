import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  CreditCard,
  Banknote,
  Smartphone,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { ordersAPI } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { formatPrice, getAssetUrl } from '../utils/formatters';

const EMPTY_ADDRESS = {
  label: 'Home',
  fullName: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'United States',
};

export default function CheckoutPage() {
  const { user, refreshProfile } = useAuth();
  const { cart, refreshCartAndWishlist } = useStore();
  const navigate = useNavigate();

  const savedAddresses = user?.addresses || [];
  const defaultAddress =
    savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null;

  const [selectedAddressId, setSelectedAddressId] = useState(
    defaultAddress ? defaultAddress._id : 'new'
  );
  const [formAddress, setFormAddress] = useState({
    ...EMPTY_ADDRESS,
    fullName: user?.name || '',
    phone: user?.phone || '',
  });
  const [saveAddress, setSaveAddress] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [demoCardNumber, setDemoCardNumber] = useState('4242 4242 4242 4242');
  const [demoCardExpiry, setDemoCardExpiry] = useState('12/28');
  const [demoCardCvc, setDemoCardCvc] = useState('123');
  const [demoUpiId, setDemoUpiId] = useState('demo-user@shopease');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (savedAddresses.length > 0 && selectedAddressId === 'new') {
      const def = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
      if (def) setSelectedAddressId(def._id);
    }
  }, [savedAddresses, selectedAddressId]);

  const { items = [], summary = {} } = cart;

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Nothing to Checkout</h1>
        <p className="text-slate-500 mb-6">Your cart is currently empty.</p>
        <Link
          to="/shop"
          className="inline-flex px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault();

    let shippingAddress;
    if (selectedAddressId !== 'new') {
      const chosen = savedAddresses.find((a) => a._id === selectedAddressId);
      if (!chosen) {
        toast.error('Please select a shipping address.');
        return;
      }
      shippingAddress = {
        fullName: chosen.fullName,
        phone: chosen.phone,
        street: chosen.street,
        city: chosen.city,
        state: chosen.state,
        postalCode: chosen.postalCode,
        country: chosen.country || 'United States',
      };
    } else {
      const required = ['fullName', 'phone', 'street', 'city', 'state', 'postalCode'];
      for (const field of required) {
        if (!String(formAddress[field] || '').trim()) {
          toast.error('Please fill in all required shipping address fields.');
          return;
        }
      }
      shippingAddress = { ...formAddress };
    }

    if (paymentMethod === 'DEMO_CARD') {
      const digits = demoCardNumber.replace(/\D/g, '');
      if (digits.length < 12) {
        toast.error('Enter a valid 16-digit test card number for Demo Payment.');
        return;
      }
      if (!demoCardExpiry.trim() || !demoCardCvc.trim()) {
        toast.error('Enter simulated expiry and CVC for Demo Card Payment.');
        return;
      }
    }

    if (paymentMethod === 'DEMO_UPI' && !demoUpiId.includes('@')) {
      toast.error('Enter a sample demo UPI / wallet ID (e.g., demo@shopease).');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        shippingAddress,
        paymentMethod,
        saveAddress: selectedAddressId === 'new' && saveAddress,
        notes: notes.trim(),
        demoPaymentInfo:
          paymentMethod === 'DEMO_CARD'
            ? { cardLast4: demoCardNumber.replace(/\D/g, '').slice(-4) }
            : paymentMethod === 'DEMO_UPI'
              ? { upiId: demoUpiId.trim() }
              : {},
      };

      const data = await ordersAPI.create(payload);
      await Promise.all([refreshCartAndWishlist(), refreshProfile()]);
      toast.success(`Order ${data.order.orderNumber} placed!`);
      navigate(`/orders/${data.order._id}`, { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <Link
        to="/cart"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 mb-6"
      >
        <ArrowLeft size={16} /> Back to Cart
      </Link>

      <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-8">Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          {/* Step 1: Shipping Address */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <MapPin size={18} />
              </div>
              <h2 className="text-lg font-bold text-slate-900">1. Shipping Address</h2>
            </div>

            {savedAddresses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => {
                  const selected = selectedAddressId === addr._id;
                  return (
                    <label
                      key={addr._id}
                      className={`cursor-pointer p-4 rounded-2xl border-2 transition-all ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50/40'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="savedAddress"
                            checked={selected}
                            onChange={() => setSelectedAddressId(addr._id)}
                            className="accent-indigo-600"
                          />
                          <span className="text-sm font-bold text-slate-900">
                            {addr.label || 'Address'}
                          </span>
                        </div>
                        {addr.isDefault && (
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-slate-800 mt-2">{addr.fullName}</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {addr.street}, {addr.city}, {addr.state} {addr.postalCode}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{addr.phone}</p>
                    </label>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setSelectedAddressId('new')}
                  className={`p-4 rounded-2xl border-2 border-dashed text-left transition-all flex flex-col justify-center ${
                    selectedAddressId === 'new'
                      ? 'border-indigo-600 bg-indigo-50/40 text-indigo-700'
                      : 'border-slate-300 text-slate-600 hover:border-slate-400'
                  }`}
                >
                  <span className="text-sm font-bold">+ Use a new shipping address</span>
                  <span className="text-xs opacity-75 mt-0.5">
                    Deliver to another home or office
                  </span>
                </button>
              </div>
            )}

            {(selectedAddressId === 'new' || savedAddresses.length === 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formAddress.fullName}
                    onChange={(e) => setFormAddress({ ...formAddress, fullName: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formAddress.phone}
                    onChange={(e) => setFormAddress({ ...formAddress, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={formAddress.street}
                    onChange={(e) => setFormAddress({ ...formAddress, street: e.target.value })}
                    placeholder="123 Market Street, Apt 4B"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={formAddress.city}
                    onChange={(e) => setFormAddress({ ...formAddress, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    State / Province *
                  </label>
                  <input
                    type="text"
                    required
                    value={formAddress.state}
                    onChange={(e) => setFormAddress({ ...formAddress, state: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Postal Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={formAddress.postalCode}
                    onChange={(e) =>
                      setFormAddress({ ...formAddress, postalCode: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Country *
                  </label>
                  <input
                    type="text"
                    required
                    value={formAddress.country}
                    onChange={(e) => setFormAddress({ ...formAddress, country: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <label className="sm:col-span-2 flex items-center gap-2 text-xs text-slate-600 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                    className="w-4 h-4 accent-indigo-600 rounded"
                  />
                  Save this shipping address to my profile for future orders
                </label>
              </div>
            )}
          </section>

          {/* Step 2: Payment Method */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <CreditCard size={18} />
              </div>
              <h2 className="text-lg font-bold text-slate-900">2. Payment Method</h2>
            </div>

            <div className="space-y-3">
              {/* Cash on Delivery */}
              <label
                className={`block cursor-pointer p-4 rounded-2xl border-2 transition-all ${
                  paymentMethod === 'COD'
                    ? 'border-indigo-600 bg-indigo-50/30'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                    className="accent-indigo-600"
                  />
                  <Banknote size={20} className="text-emerald-600 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">Cash on Delivery (COD)</p>
                    <p className="text-xs text-slate-500">
                      Pay in cash when your order is delivered to your doorstep.
                    </p>
                  </div>
                </div>
              </label>

              {/* Demo Card Payment */}
              <label
                className={`block cursor-pointer p-4 rounded-2xl border-2 transition-all ${
                  paymentMethod === 'DEMO_CARD'
                    ? 'border-indigo-600 bg-indigo-50/30'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'DEMO_CARD'}
                      onChange={() => setPaymentMethod('DEMO_CARD')}
                      className="accent-indigo-600"
                    />
                    <CreditCard size={20} className="text-indigo-600 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Demo Card Payment (Simulated)
                      </p>
                      <p className="text-xs text-slate-500">
                        Simulated checkout for testing — no real bank or card transaction occurs.
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
                    Demo Mode Only
                  </span>
                </div>

                {paymentMethod === 'DEMO_CARD' && (
                  <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                    <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Simulated Demo Payment:</strong> Do not enter real credit card
                        numbers. This option simulates an approved online checkout and marks the
                        order as <em>Paid (Demo)</em> for testing purposes only.
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Test Card Number
                        </label>
                        <input
                          type="text"
                          value={demoCardNumber}
                          onChange={(e) => setDemoCardNumber(e.target.value)}
                          placeholder="4242 4242 4242 4242"
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Expiry (MM/YY)
                        </label>
                        <input
                          type="text"
                          value={demoCardExpiry}
                          onChange={(e) => setDemoCardExpiry(e.target.value)}
                          placeholder="12/28"
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Test CVC
                        </label>
                        <input
                          type="text"
                          value={demoCardCvc}
                          onChange={(e) => setDemoCardCvc(e.target.value)}
                          placeholder="123"
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </label>

              {/* Demo UPI / Instant Wallet */}
              <label
                className={`block cursor-pointer p-4 rounded-2xl border-2 transition-all ${
                  paymentMethod === 'DEMO_UPI'
                    ? 'border-indigo-600 bg-indigo-50/30'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'DEMO_UPI'}
                      onChange={() => setPaymentMethod('DEMO_UPI')}
                      className="accent-indigo-600"
                    />
                    <Smartphone size={20} className="text-sky-600 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Demo Instant Wallet / UPI (Simulated)
                      </p>
                      <p className="text-xs text-slate-500">
                        Simulated instant digital payment — not connected to any real processor.
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
                    Demo Mode Only
                  </span>
                </div>

                {paymentMethod === 'DEMO_UPI' && (
                  <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                    <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>Not a Real Payment:</strong> Enter any sample demo ID to simulate
                        instant confirmation.
                      </span>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Demo Wallet / UPI ID
                      </label>
                      <input
                        type="text"
                        value={demoUpiId}
                        onChange={(e) => setDemoUpiId(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>
                )}
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Order Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery instructions or gate code..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
              />
            </div>
          </section>
        </div>

        {/* Summary Column */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900">Order Review</h2>

            <div className="max-h-64 overflow-y-auto space-y-3 pr-1">
              {items.map(({ product, quantity, lineTotal }) => (
                <div key={product._id} className="flex items-center gap-3">
                  <img
                    src={getAssetUrl(product.images?.[0]?.url)}
                    alt={product.name}
                    className="w-12 h-12 rounded-xl object-cover bg-slate-50 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 truncate">{product.name}</p>
                    <p className="text-xs text-slate-500">Qty: {quantity}</p>
                  </div>
                  <span className="text-xs font-bold text-slate-900 tabular-nums">
                    {formatPrice(lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {formatPrice(summary.subtotal)}
                </span>
              </div>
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
                <span>Tax (8%)</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {formatPrice(summary.taxPrice)}
                </span>
              </div>
              <div className="border-t border-slate-200 pt-3 flex justify-between items-baseline">
                <span className="font-bold text-slate-900">Order Total</span>
                <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                  {formatPrice(summary.totalPrice)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 shadow-md shadow-indigo-600/20 transition-all"
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" /> Placing Order...
                </>
              ) : (
                <>
                  <CheckCircle2 size={17} />
                  {paymentMethod === 'COD'
                    ? 'Place Cash on Delivery Order'
                    : 'Complete Demo Order'}
                </>
              )}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 text-center">
              <Lock size={12} /> Totals verified server-side against live inventory
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
