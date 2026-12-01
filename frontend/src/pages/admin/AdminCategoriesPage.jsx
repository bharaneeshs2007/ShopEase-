import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { categoriesAPI } from '../../api/services';
import { extractErrorMessage } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import { getAssetUrl } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminCategoriesPage() {
  const { refreshCategories } = useStore();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [displayOrder, setDisplayOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await categoriesAPI.getAll({ includeInactive: 'true' });
      setCategories(data.categories || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openModal = (cat = null) => {
    if (cat) {
      setEditingId(cat._id);
      setName(cat.name);
      setDescription(cat.description || '');
      setImageUrl(cat.image || '');
      setDisplayOrder(String(cat.displayOrder ?? 0));
      setIsActive(cat.isActive !== false);
    } else {
      setEditingId(null);
      setName('');
      setDescription('');
      setImageUrl('');
      setDisplayOrder(String(categories.length + 1));
      setIsActive(true);
    }
    setImageFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', name.trim());
      fd.append('description', description.trim());
      fd.append('displayOrder', displayOrder);
      fd.append('isActive', String(isActive));
      if (imageFile) {
        fd.append('image', imageFile);
      } else {
        fd.append('image', imageUrl.trim());
      }

      if (editingId) {
        await categoriesAPI.update(editingId, fd);
        toast.success('Category updated!');
      } else {
        await categoriesAPI.create(fd);
        toast.success('Category created!');
      }

      setModalOpen(false);
      await Promise.all([loadCategories(), refreshCategories()]);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await categoriesAPI.remove(cat._id);
      toast.success('Category deleted.');
      await Promise.all([loadCategories(), refreshCategories()]);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900">Product Categories</h2>
        <button
          type="button"
          onClick={() => openModal(null)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <Plus size={16} /> Add Category
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading categories..." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex items-start gap-3.5"
            >
              <div className="w-16 h-16 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden shrink-0">
                {cat.image ? (
                  <img
                    src={getAssetUrl(cat.image)}
                    alt={cat.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-bold text-indigo-600">
                    {cat.name.charAt(0)}
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 truncate">{cat.name}</h3>
                  {!cat.isActive && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-slate-100 text-slate-500">
                      Hidden
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{cat.description}</p>
                <p className="text-xs font-semibold text-indigo-600 mt-2">
                  {cat.productCount || 0} product(s)
                </p>
              </div>

              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => openModal(cat)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setModalOpen(false)} />
          <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl p-6 z-10">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingId ? 'Edit Category' : 'Add Category'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category Image
                </label>
                <div className="flex items-center gap-2 mb-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-300 cursor-pointer hover:bg-slate-50">
                    <Upload size={14} /> Upload File
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                  {imageFile && <span className="text-xs text-indigo-600 truncate">{imageFile.name}</span>}
                </div>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Or paste image URL..."
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="w-28">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Order</label>
                  <input
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-700 mt-4">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  Active
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
