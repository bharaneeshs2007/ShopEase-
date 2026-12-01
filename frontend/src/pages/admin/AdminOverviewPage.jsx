import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DollarSign,
  ShoppingBag,
  Package,
  Users,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { adminAPI } from '../../api/services';
import { formatDate, formatPrice, getAssetUrl, ORDER_STATUS_STYLES } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminOverviewPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    adminAPI
      .getStats()
      .then((data) => {
        if (active) setStats(data.stats);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading || !stats) {
    return <LoadingSpinner label="Loading store analytics..." />;
  }

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatPrice(stats.totalRevenue),
      sub: `Avg order ${formatPrice(stats.averageOrderValue)}`,
      icon: DollarSign,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders,
      sub: `${stats.ordersByStatus?.Pending || 0} pending review`,
      icon: ShoppingBag,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Catalog Products',
      value: stats.totalProducts,
      sub: `${stats.activeProducts} active · ${stats.totalCategories} categories`,
      icon: Package,
      color: 'bg-violet-50 text-violet-600',
    },
    {
      label: 'Registered Customers',
      value: stats.totalCustomers,
      sub: 'MongoDB verified accounts',
      icon: Users,
      color: 'bg-sky-50 text-sky-600',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {kpi.label}
              </span>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${kpi.color}`}>
                <kpi.icon size={18} />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums">{kpi.value}</p>
            <p className="text-xs text-slate-500">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Orders by Status */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="text-sm font-bold text-slate-900 mb-4">Orders by Status</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {Object.entries(stats.ordersByStatus || {}).map(([status, count]) => (
            <div
              key={status}
              className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-center"
            >
              <span
                className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold border mb-1.5 ${
                  ORDER_STATUS_STYLES[status] || 'bg-slate-100'
                }`}
              >
                {status}
              </span>
              <p className="text-xl font-extrabold text-slate-900 tabular-nums">{count}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Recent Orders */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Recent Orders</h2>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Manage All <ArrowRight size={14} />
            </Link>
          </div>

          {stats.recentOrders?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="pb-2.5 font-semibold">Order</th>
                    <th className="pb-2.5 font-semibold">Customer</th>
                    <th className="pb-2.5 font-semibold">Status</th>
                    <th className="pb-2.5 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.recentOrders.map((order) => (
                    <tr key={order._id}>
                      <td className="py-3 font-bold text-slate-900 tabular-nums">
                        {order.orderNumber}
                        <p className="text-[11px] font-normal text-slate-400">
                          {formatDate(order.createdAt)}
                        </p>
                      </td>
                      <td className="py-3 text-slate-700">
                        {order.user?.name || order.shippingAddress?.fullName}
                      </td>
                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            ORDER_STATUS_STYLES[order.orderStatus] || 'bg-slate-100'
                          }`}
                        >
                          {order.orderStatus}
                        </span>
                      </td>
                      <td className="py-3 text-right font-bold text-slate-900 tabular-nums">
                        {formatPrice(order.totalPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">No orders placed yet.</p>
          )}
        </div>

        {/* Low Stock Alert */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-500" />
              <h2 className="text-sm font-bold text-slate-900">Low Stock Alerts (&le; 5)</h2>
            </div>
            <Link
              to="/admin/products"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Inventory <ArrowRight size={14} />
            </Link>
          </div>

          {stats.lowStockProducts?.length > 0 ? (
            <div className="space-y-3">
              {stats.lowStockProducts.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <img
                    src={getAssetUrl(item.images?.[0]?.url)}
                    alt={item.name}
                    className="w-10 h-10 rounded-lg object-cover bg-white shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-500">{item.category?.name}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                      item.stock === 0
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.stock} left
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">
              All active products are well stocked.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
