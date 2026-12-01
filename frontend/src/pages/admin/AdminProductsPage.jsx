import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, Upload, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminAPI, productsAPI } from '../../api/services';
import { extractErrorMessage } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import { formatPrice, getAssetUrl } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const INITIAL_FORM = {
  name: '',
  shortDescription: '',
  description: '',
  price: '',
  originalPrice: '',
  category: '',
  brand: '',
  sku: '',
  stock: '10',
  tags: '',
  isFeatured: false,
  isActive: true,
  specifications: [{ key: '', value: '' }],
  existingImages: [],
};

export default function AdminProductsPage() {
  const { categories, refreshCategories } = useStore();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [newFiles, setNewFiles] = useState([]);
  const [newFilePreviews, setNewFilePreviews] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminAPI.getProducts({ search, status: statusFilter, page, limit: 20 });
      setProducts(data.products || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(loadProducts, 200);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...INITIAL_FORM,
      category: categories[0]?._id || '',
    });
    setNewFiles([]);
    setNewFilePreviews([]);
    setImageUrlInput('');
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name || '',
      shortDescription: product.shortDescription || '',
      description: product.description || '',
      price: String(product.price ?? ''),
      originalPrice: product.originalPrice ? String(product.originalPrice) : '',
      category: product.category?._id || product.category || '',
      brand: product.brand || '',
      sku: product.sku || '',
      stock: String(product.stock ?? 0),
      tags: Array.isArray(product.tags) ? product.tags.join(', ') : '',
      isFeatured: Boolean(product.isFeatured),
      isActive: product.isActive !== false,
      specifications:
        product.specifications?.length > 0
          ? product.specifications.map((s) => ({ key: s.key, value: s.value }))
          : [{ key: '', value: '' }],
      existingImages: product.images || [],
    });
    setNewFiles([]);
    setNewFilePreviews([]);
    setImageUrlInput('');
    setModalOpen(true);
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setNewFiles((prev) => [...prev, ...files]);
    const previews = files.map((file) => ({
      name: file.name,
      preview: URL.createObjectURL(file),
    }));
    setNewFilePreviews((prev) => [...prev, ...previews]);
  };

  const removeNewFile = (idx) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
    setNewFilePreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const removeExistingImage = (idx) => {
    setForm((prev) => ({
      ...prev,
      existingImages: prev.existingImages.filter((_, i) => i !== idx),
    }));
  };

  const addExternalImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    setForm((prev) => ({
      ...prev,
      existingImages: [...prev.existingImages, { url, alt: prev.name || 'Product image' }],
    }));
    setImageUrlInput('');
  };

  const updateSpec = (idx, field, val) => {
    setForm((prev) => {
      const next = [...prev.specifications];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, specifications: next };
    });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!form.category) {
      toast.error('Please select a category.');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('shortDescription', form.shortDescription.trim());
      fd.append('description', form.description.trim());
      fd.append('price', form.price);
      fd.append('originalPrice', form.originalPrice);
      fd.append('category', form.category);
      fd.append('brand', form.brand.trim() || 'ShopEase');
      if (form.sku.trim()) fd.append('sku', form.sku.trim());
      fd.append('stock', form.stock);
      fd.append('isFeatured', String(form.isFeatured));
      fd.append('isActive', String(form.isActive));
      fd.append(
        'tags',
        JSON.stringify(
          form.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        )
      );
      fd.append(
        'specifications',
        JSON.stringify(form.specifications.filter((s) => s.key.trim() && s.value.trim()))
      );
      fd.append('existingImages', JSON.stringify(form.existingImages));

      for (const file of newFiles) {
        fd.append('images', file);
      }

      if (editingId) {
        await productsAPI.update(editingId, fd);
        toast.success('Product updated successfully!');
      } else {
        await productsAPI.create(fd);
        toast.success('Product created successfully!');
      }

      setModalOpen(false);
      await Promise.all([loadProducts(), refreshCategories()]);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}" permanently?`)) return;
    try {
      await productsAPI.remove(product._id);
      toast.success('Product deleted.');
      await Promise.all([loadProducts(), refreshCategories()]);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const previewDiscount =
    Number(form.originalPrice) > Number(form.price) && Number(form.price) > 0
      ? Math.round(
          ((Number(form.originalPrice) - Number(form.price)) / Number(form.originalPrice)) * 100
        )
      : 0;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, brand, SKU..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive</option>
            <option value="low_stock">Low Stock (&le; 5)</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
        >
          <Plus size={16} /> Add Product
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading products..." />
        ) : products.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No products found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Stock</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => (
                  <tr key={product._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={getAssetUrl(product.images?.[0]?.url)}
                          alt={product.name}
                          className="w-11 h-11 rounded-xl object-contain p-0.5 bg-white border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate max-w-[240px]">
                            {product.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {product.brand} {product.sku ? `· ${product.sku}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-600">
                      {product.category?.name || '—'}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span className="font-bold text-slate-900">{formatPrice(product.price)}</span>
                      {product.discountPercent > 0 && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                          -{product.discountPercent}%
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          product.stock === 0
                            ? 'bg-rose-100 text-rose-700'
                            : product.stock <= 5
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {product.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          product.isActive
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {product.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                          title="Edit product"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product)}
                          className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                          title="Delete product"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.pages > 1 && (
        <div className="flex items-center justify-between bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs">
          <span className="text-slate-500">
            Showing page <strong>{pagination.page}</strong> of <strong>{pagination.pages}</strong>{' '}
            ({pagination.total} products)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.pages}
              onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
              className="px-3 py-1.5 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setModalOpen(false)} />
          <div className="relative bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl p-6 z-10">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand</label>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="ShopEase"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Original Price (₹) {previewDiscount > 0 && `— ${previewDiscount}% OFF`}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.originalPrice}
                    onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                    placeholder="Optional for discount label"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    SKU (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="SE-PROD-001"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Short Description
                  </label>
                  <input
                    type="text"
                    value={form.shortDescription}
                    onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Description *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>

                {/* Product Images Upload + URL */}
                <div className="sm:col-span-2 space-y-2.5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Product Images
                  </label>

                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer">
                      <Upload size={14} /> Upload Image Files
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>

                    <div className="flex-1 min-w-[200px] flex gap-1.5">
                      <input
                        type="text"
                        value={imageUrlInput}
                        onChange={(e) => setImageUrlInput(e.target.value)}
                        placeholder="Or paste image URL..."
                        className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                      <button
                        type="button"
                        onClick={addExternalImageUrl}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 text-white"
                      >
                        Add URL
                      </button>
                    </div>
                  </div>

                  {(form.existingImages.length > 0 || newFilePreviews.length > 0) && (
                    <div className="flex flex-wrap gap-2.5 pt-2">
                      {form.existingImages.map((img, idx) => (
                        <div key={`ex-${idx}`} className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-white">
                          <img
                            src={getAssetUrl(img.url)}
                            alt="Existing"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeExistingImage(idx)}
                            className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-slate-900/75 text-white"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                      {newFilePreviews.map((item, idx) => (
                        <div key={`new-${idx}`} className="relative w-16 h-16 rounded-xl overflow-hidden border-2 border-indigo-400 bg-white">
                          <img
                            src={item.preview}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeNewFile(idx)}
                            className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-slate-900/75 text-white"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Specifications */}
                <div className="sm:col-span-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Specifications (Optional)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          specifications: [...prev.specifications, { key: '', value: '' }],
                        }))
                      }
                      className="text-xs font-semibold text-indigo-600"
                    >
                      + Add Row
                    </button>
                  </div>
                  {form.specifications.map((spec, idx) => (
                    <div key={idx} className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Key (e.g., Weight)"
                        value={spec.key}
                        onChange={(e) => updateSpec(idx, 'key', e.target.value)}
                        className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl"
                      />
                      <input
                        type="text"
                        placeholder="Value (e.g., 250g)"
                        value={spec.value}
                        onChange={(e) => updateSpec(idx, 'value', e.target.value)}
                        className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl"
                      />
                    </div>
                  ))}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                    placeholder="wireless, audio, travel"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                    className="accent-indigo-600"
                  />
                  Feature on Homepage
                </label>

                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="accent-indigo-600"
                  />
                  Active in Storefront
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  {editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
