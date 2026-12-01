import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronRight, ShoppingBag } from 'lucide-react';
import { ordersAPI } from '../api/services';
import {
  formatDate,
  formatPrice,
  getAssetUrl,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
} from '../utils/formatters';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    ordersAPI
      .getMine()
      .then((data) => {
        if (active) setOrders(data.orders || []);
      })
      .catch(() => {
        if (active) setOrders([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading your order history..." />;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="pb-6 border-b border-slate-200 mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">My Orders</h1>
        <p className="text-sm text-slate-500 mt-1">
          Track active shipments and review past purchases
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-3xl p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 mx-auto mb-4">
            <Package size={28} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">No orders placed yet</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            When you place an order, you can track delivery status and view receipts right here.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
          >
            <ShoppingBag size={16} /> Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order._id}
              to={`/orders/${order._id}`}
              className="block bg-white border border-slate-200 rounded-2xl p-5 hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                    {order.orderNumber}
                  </p>
                  <p className="text-xs text-slate-500">Placed {formatDate(order.createdAt, true)}</p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                      PAYMENT_STATUS_STYLES[order.paymentStatus] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {order.paymentStatus}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                      ORDER_STATUS_STYLES[order.orderStatus] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {order.orderStatus}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4">
                <div className="flex items-center gap-3 overflow-x-auto">
                  {order.items.slice(0, 4).map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2.5 shrink-0">
                      <img
                        src={getAssetUrl(item.image)}
                        alt={item.name}
                        className="w-12 h-12 rounded-xl object-cover bg-slate-50 border border-slate-100"
                      />
                      <div className="max-w-[140px]">
                        <p className="text-xs font-semibold text-slate-900 truncate">{item.name}</p>
                        <p className="text-[11px] text-slate-500">Qty: {item.quantity}</p>
                      </div>
                    </div>
                  ))}
                  {order.items.length > 4 && (
                    <span className="text-xs font-semibold text-slate-500">
                      +{order.items.length - 4} more
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0 ml-auto">
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Total</p>
                    <p className="text-base font-extrabold text-slate-900 tabular-nums">
                      {formatPrice(order.totalPrice)}
                    </p>
                  </div>
                  <ChevronRight size={18} className="text-slate-400" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
