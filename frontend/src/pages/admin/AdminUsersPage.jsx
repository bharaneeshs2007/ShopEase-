import { useCallback, useEffect, useState } from 'react';
import { Search, Trash2, Shield, UserCheck, UserX } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../api/services';
import { extractErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatPrice } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminAPI.getUsers({ search, role: roleFilter, limit: 50 });
      setUsers(data.users || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 200);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const handleToggleRole = async (target) => {
    const nextRole = target.role === 'admin' ? 'customer' : 'admin';
    if (!window.confirm(`Change ${target.name}'s role to "${nextRole}"?`)) return;
    try {
      const data = await adminAPI.updateUser(target._id, { role: nextRole });
      setUsers((prev) => prev.map((u) => (u._id === target._id ? { ...u, ...data.user } : u)));
      toast.success(`Updated role to ${nextRole}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleToggleActive = async (target) => {
    try {
      const data = await adminAPI.updateUser(target._id, { isActive: !target.isActive });
      setUsers((prev) => prev.map((u) => (u._id === target._id ? { ...u, ...data.user } : u)));
      toast.success(data.user.isActive ? 'User activated.' : 'User deactivated.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteUser = async (target) => {
    if (!window.confirm(`Delete user "${target.email}" permanently?`)) return;
    try {
      await adminAPI.deleteUser(target._id);
      setUsers((prev) => prev.filter((u) => u._id !== target._id));
      toast.success('User deleted.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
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
            placeholder="Search users by name or email..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="all">All Roles</option>
          <option value="customer">Customers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading users..." />
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No users found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Orders</th>
                  <th className="px-4 py-3 font-semibold">Total Spent</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isSelf = u._id === currentUser?._id;
                  return (
                    <tr key={u._id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">
                          {u.name}{' '}
                          {isSelf && (
                            <span className="text-[10px] font-semibold text-indigo-600">(You)</span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                        <p className="text-[11px] text-slate-400">
                          Joined {formatDate(u.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                            u.role === 'admin'
                              ? 'bg-indigo-100 text-indigo-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold tabular-nums">
                        {u.orderCount || 0}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold text-slate-900 tabular-nums">
                        {formatPrice(u.totalSpent || 0)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            u.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleToggleRole(u)}
                            title={u.role === 'admin' ? 'Demote to customer' : 'Promote to admin'}
                            className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30"
                          >
                            <Shield size={15} />
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleToggleActive(u)}
                            title={u.isActive ? 'Deactivate user' : 'Activate user'}
                            className="p-2 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 disabled:opacity-30"
                          >
                            {u.isActive ? <UserX size={15} /> : <UserCheck size={15} />}
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleDeleteUser(u)}
                            title="Delete user"
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
