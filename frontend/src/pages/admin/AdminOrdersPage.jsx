import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../api/services';
import { extractErrorMessage } from '../../api/client';
import {
  formatDate,
  formatPrice,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
} from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminAPI.getOrders({ status: statusFilter, search, limit: 50 });
      setOrders(data.orders || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(loadOrders, 200);
    return () => clearTimeout(timer);
  }, [loadOrders]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const data = await adminAPI.updateOrderStatus(orderId, { orderStatus: nextStatus });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      toast.success(data.message);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order # or customer..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="all">All Order Statuses</option>
          {STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading customer orders..." />
        ) : orders.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No matching orders found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Customer &amp; Address</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Order Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 align-top">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-900 tabular-nums">{order.orderNumber}</p>
                      <p className="text-xs text-slate-500">{formatDate(order.createdAt, true)}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-semibold text-slate-900">
                        {order.user?.name || order.shippingAddress?.fullName}
                      </p>
                      <p className="text-slate-500">{order.user?.email}</p>
                      <p className="text-slate-500 mt-1">
                        {order.shippingAddress?.city}, {order.shippingAddress?.state}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      {order.items.map((item, idx) => (
                        <p key={idx} className="truncate max-w-[200px]">
                          {item.quantity}&times; {item.name}
                        </p>
                      ))}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full font-semibold border ${
                          PAYMENT_STATUS_STYLES[order.paymentStatus] || 'bg-slate-100'
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-1">{order.paymentMethod}</p>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-900 tabular-nums">
                      {formatPrice(order.totalPrice)}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        disabled={updatingId === order._id || order.orderStatus === 'Cancelled'}
                        value={order.orderStatus}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border focus:outline-none ${
                          ORDER_STATUS_STYLES[order.orderStatus] || 'bg-white border-slate-200'
                        }`}
                      >
                        {STATUSES.map((st) => (
                          <option key={st} value={st} className="bg-white text-slate-900">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
