import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, Search, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { productsAPI } from '../api/services';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/shop/ProductCard';
import ProductSkeleton from '../components/common/ProductSkeleton';

const PRICE_PRESETS = [
  { label: 'Under ₹2,500', min: '', max: '2500' },
  { label: '₹2,500 – ₹15,000', min: '2500', max: '15000' },
  { label: '₹15,000 – ₹50,000', min: '15000', max: '50000' },
  { label: '₹50,000+', min: '50000', max: '' },
];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useStore();

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || 'all';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minRating = searchParams.get('minRating') || '';
  const discount = searchParams.get('discount') || '';
  const inStock = searchParams.get('inStock') || '';
  const featured = searchParams.get('featured') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page') || 1);

  const [localSearch, setLocalSearch] = useState(search);
  const [localMinPrice, setLocalMinPrice] = useState(minPrice);
  const [localMaxPrice, setLocalMaxPrice] = useState(maxPrice);

  useEffect(() => {
    setLocalSearch(search);
    setLocalMinPrice(minPrice);
    setLocalMaxPrice(maxPrice);
  }, [search, minPrice, maxPrice]);

  useEffect(() => {
    let active = true;
    async function fetchCatalog() {
      setLoading(true);
      try {
        const params = {
          page,
          limit: 15,
          sort,
        };
        if (search) params.search = search;
        if (category && category !== 'all') params.category = category;
        if (minPrice !== '') params.minPrice = minPrice;
        if (maxPrice !== '') params.maxPrice = maxPrice;
        if (minRating !== '') params.minRating = minRating;
        if (discount === 'true') params.discount = 'true';
        if (inStock === 'true') params.inStock = 'true';
        if (featured === 'true') params.featured = 'true';

        const data = await productsAPI.getAll(params);
        if (!active) return;
        setProducts(data.products || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
      } catch {
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchCatalog();
    return () => {
      active = false;
    };
  }, [search, category, minPrice, maxPrice, minRating, discount, inStock, featured, sort, page]);

  const updateParams = (updates, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v === '' || v === null || v === undefined || v === 'all' || v === false) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    }
    if (resetPage) next.delete('page');
    setSearchParams(next);
  };

  const applyPriceFilter = (e) => {
    e.preventDefault();
    updateParams({ minPrice: localMinPrice, maxPrice: localMaxPrice });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParams({ search: localSearch.trim() });
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const activeCategoryName =
    categories.find((c) => c.slug === category || c._id === category)?.name || 'All Products';

  const hasActiveFilters = Boolean(
    search ||
      (category && category !== 'all') ||
      minPrice ||
      maxPrice ||
      minRating ||
      discount ||
      inStock ||
      featured
  );

  const filterPanelContent = (
    <div className="space-y-6">
      {/* Search inside Shop */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2.5">
          Search Catalog
        </h3>
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Keywords or brand..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-indigo-500"
          />
        </form>
      </div>

      {/* Category Filter */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2.5">
          Categories
        </h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateParams({ category: 'all' })}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${
              category === 'all'
                ? 'bg-indigo-50 text-indigo-700 font-semibold'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span>All Categories</span>
          </button>
          {categories.map((cat) => {
            const active = category === cat.slug || category === cat._id;
            return (
              <button
                key={cat._id}
                type="button"
                onClick={() => updateParams({ category: cat.slug })}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{cat.name}</span>
                <span className="text-xs text-slate-400 tabular-nums">{cat.productCount || 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Filter */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2.5">
          Price Range
        </h3>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {PRICE_PRESETS.map((preset) => {
            const isSelected = minPrice === preset.min && maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => updateParams({ minPrice: preset.min, maxPrice: preset.max })}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <form onSubmit={applyPriceFilter} className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            value={localMinPrice}
            onChange={(e) => setLocalMinPrice(e.target.value)}
            placeholder="Min ₹"
            className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
          />
          <span className="text-slate-400">–</span>
          <input
            type="number"
            min="0"
            value={localMaxPrice}
            onChange={(e) => setLocalMaxPrice(e.target.value)}
            placeholder="Max ₹"
            className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-indigo-600 shrink-0"
          >
            Go
          </button>
        </form>
      </div>

      {/* Rating Filter */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2.5">
          Minimum Rating
        </h3>
        <div className="space-y-1">
          {[
            { label: 'Any rating', value: '' },
            { label: '4★ & above', value: '4' },
            { label: '3★ & above', value: '3' },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => updateParams({ minRating: opt.value })}
              className={`w-full text-left px-3 py-1.5 rounded-xl text-sm transition-colors ${
                minRating === opt.value
                  ? 'bg-indigo-50 text-indigo-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Toggles */}
      <div className="space-y-2.5 pt-2 border-t border-slate-200">
        <label className="flex items-center justify-between cursor-pointer text-sm text-slate-700">
          <span>On Sale / Discounted</span>
          <input
            type="checkbox"
            checked={discount === 'true'}
            onChange={(e) => updateParams({ discount: e.target.checked ? 'true' : '' })}
            className="w-4 h-4 accent-indigo-600 rounded"
          />
        </label>
        <label className="flex items-center justify-between cursor-pointer text-sm text-slate-700">
          <span>In Stock Only</span>
          <input
            type="checkbox"
            checked={inStock === 'true'}
            onChange={(e) => updateParams({ inStock: e.target.checked ? 'true' : '' })}
            className="w-4 h-4 accent-indigo-600 rounded"
          />
        </label>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw size={14} /> Reset All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1">
            ShopEase Catalog
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {search ? `Results for "${search}"` : activeCategoryName}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {pagination.total} product{pagination.total === 1 ? '' : 's'} available
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <SlidersHorizontal size={16} /> Filters
          </button>

          <select
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            aria-label="Sort products"
            className="px-3.5 py-2 text-sm font-medium bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="popular">Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="discount">Biggest Discount</option>
          </select>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 bg-white border border-slate-200/80 rounded-2xl p-5">
            {filterPanelContent}
          </div>
        </aside>

        {/* Product Results */}
        <div className="lg:col-span-9">
          {loading ? (
            <ProductSkeleton count={6} />
          ) : products.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-3xl p-12 text-center">
              <h2 className="text-lg font-bold text-slate-900 mb-2">No matching products found</h2>
              <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
                Try adjusting your price range, clearing search keywords, or browsing all
                categories.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
              >
                <RotateCcw size={15} /> Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex items-center justify-center gap-1.5 sm:gap-2 mt-10 flex-wrap">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => updateParams({ page: page - 1 }, false)}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  {Array.from({ length: pagination.pages })
                    .map((_, idx) => idx + 1)
                    .filter(
                      (p) => p === 1 || p === pagination.pages || Math.abs(p - page) <= 2
                    )
                    .map((p, idx, arr) => {
                      const prev = arr[idx - 1];
                      const showEllipsis = prev && p - prev > 1;
                      return (
                        <span key={p} className="inline-flex items-center gap-1.5">
                          {showEllipsis && <span className="px-1 text-slate-400">...</span>}
                          <button
                            type="button"
                            onClick={() => updateParams({ page: p }, false)}
                            className={`w-10 h-10 rounded-xl text-sm font-semibold tabular-nums transition-colors ${
                              p === page
                                ? 'bg-indigo-600 text-white'
                                : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {p}
                          </button>
                        </span>
                      );
                    })}
                  <button
                    type="button"
                    disabled={page >= pagination.pages}
                    onClick={() => updateParams({ page: page + 1 }, false)}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                    aria-label="Next page"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-full max-w-xs bg-white h-full overflow-y-auto p-5 z-10 shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">Filter Products</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>
            {filterPanelContent}
          </div>
        </div>
      )}
    </div>
  );
}
