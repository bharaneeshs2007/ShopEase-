import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  CreditCard,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ordersAPI } from '../api/services';
import { extractErrorMessage } from '../api/client';
import {
  formatDate,
  formatPrice,
  getAssetUrl,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
} from '../utils/formatters';
import LoadingSpinner from '../components/common/LoadingSpinner';

const TRACKING_STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    let active = true;
    ordersAPI
      .getById(id)
      .then((data) => {
        if (active) setOrder(data.order);
      })
      .catch(() => {
        if (active) setOrder(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleCancelOrder = async () => {
    if (!window.confirm('Cancel this order and restore items to inventory?')) return;
    setCancelling(true);
    try {
      const data = await ordersAPI.cancel(order._id, 'Cancelled by customer.');
      setOrder(data.order);
      toast.success('Order cancelled.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading order details..." />;
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Order Not Found</h1>
        <Link to="/orders" className="text-sm font-semibold text-indigo-600">
          Back to My Orders
        </Link>
      </div>
    );
  }

  const currentStepIndex = TRACKING_STEPS.indexOf(order.orderStatus);
  const canCancel = ['Pending', 'Confirmed'].includes(order.orderStatus);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft size={16} /> Back to My Orders
      </Link>

      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Order Receipt
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
            {order.orderNumber}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Placed on {formatDate(order.createdAt, true)}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <span
            className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
              PAYMENT_STATUS_STYLES[order.paymentStatus] || 'bg-slate-100'
            }`}
          >
            {order.paymentStatus}
          </span>
          <span
            className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
              ORDER_STATUS_STYLES[order.orderStatus] || 'bg-slate-100'
            }`}
          >
            {order.orderStatus}
          </span>
          {canCancel && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancelOrder}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
            >
              <XCircle size={14} /> {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>
      </div>

      {/* Demo Transaction Banner if applicable */}
      {order.paymentDetails?.isDemoTransaction && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          <AlertTriangle size={19} className="text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Demo Payment Notice:</strong> This order was placed using a simulated demo
            payment ({order.paymentDetails.demoReference}). No real financial transaction or card
            charge occurred.
          </div>
        </div>
      )}

      {/* Progress Tracker */}
      {order.orderStatus !== 'Cancelled' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-sm font-bold text-slate-900 mb-5">Delivery Progress</h2>
          <div className="grid grid-cols-5 gap-2">
            {TRACKING_STEPS.map((step, idx) => {
              const completed = idx <= currentStepIndex;
              return (
                <div key={step} className="flex flex-col items-center text-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 ${
                      completed ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {completed ? <CheckCircle2 size={16} /> : <Clock size={15} />}
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      completed ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Items */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Items ({order.items.length})</h2>
          <div className="divide-y divide-slate-100">
            {order.items.map((item, idx) => (
              <div key={idx} className="py-4 first:pt-0 last:pb-0 flex items-center gap-4">
                <img
                  src={getAssetUrl(item.image)}
                  alt={item.name}
                  className="w-16 h-16 rounded-xl object-cover bg-slate-50 border border-slate-100 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  {item.slug ? (
                    <Link
                      to={`/product/${item.slug}`}
                      className="text-sm font-bold text-slate-900 hover:text-indigo-600 line-clamp-1"
                    >
                      {item.name}
                    </Link>
                  ) : (
                    <p className="text-sm font-bold text-slate-900">{item.name}</p>
                  )}
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {formatPrice(item.price)} &times; {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Shipping, Payment, Totals */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <MapPin size={16} className="text-indigo-600" /> Shipping Address
            </div>
            <div className="text-xs text-slate-600 space-y-0.5 leading-relaxed">
              <p className="font-semibold text-slate-900">{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.street}</p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.postalCode}
              </p>
              <p>{order.shippingAddress.country}</p>
              <p className="pt-1 text-slate-500">Phone: {order.shippingAddress.phone}</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CreditCard size={16} className="text-indigo-600" /> Payment &amp; Summary
            </div>
            <p className="text-xs text-slate-600">{order.paymentDetails?.methodLabel}</p>
            {order.paymentDetails?.simulatedCardLast4 && (
              <p className="text-xs text-slate-500 tabular-nums">
                Demo Card ending in •••• {order.paymentDetails.simulatedCardLast4}
              </p>
            )}
            <div className="border-t border-slate-100 pt-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPrice(order.itemsPrice)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="tabular-nums">
                  {order.shippingPrice === 0 ? 'FREE' : formatPrice(order.shippingPrice)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tax</span>
                <span className="tabular-nums">{formatPrice(order.taxPrice)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 text-sm pt-2 border-t border-slate-100">
                <span>Total</span>
                <span className="tabular-nums">{formatPrice(order.totalPrice)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Status Timeline History */}
      {order.statusHistory?.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-sm font-bold text-slate-900 mb-4">Activity History</h2>
          <div className="space-y-3">
            {order.statusHistory.map((entry, idx) => (
              <div key={idx} className="flex items-start gap-3 text-xs">
                <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-slate-700 shrink-0">
                  {entry.status}
                </span>
                <span className="text-slate-600 flex-1">{entry.note}</span>
                <span className="text-slate-400 shrink-0">
                  {formatDate(entry.updatedAt, true)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
