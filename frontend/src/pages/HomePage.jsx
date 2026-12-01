import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  Truck,
  ShieldCheck,
  CreditCard,
  RotateCcw,
  Tag,
} from 'lucide-react';
import { productsAPI } from '../api/services';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/shop/ProductCard';
import ProductSkeleton from '../components/common/ProductSkeleton';
import { formatPrice, getAssetUrl } from '../utils/formatters';

export default function HomePage() {
  const { categories } = useStore();
  const [featured, setFeatured] = useState([]);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHome() {
      setLoading(true);
      try {
        const [featuredRes, dealsRes] = await Promise.all([
          productsAPI.getAll({ featured: 'true', limit: 8, sort: 'popular' }),
          productsAPI.getAll({ discount: 'true', limit: 4, sort: 'discount' }),
        ]);
        if (!active) return;
        setFeatured(featuredRes.products || []);
        setDeals(dealsRes.products || []);
      } catch {
        // Empty fallback handled smoothly
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  const heroSpotlight = featured.slice(0, 2);

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-slate-50/70 via-white to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold">
                <Sparkles size={14} />
                Curated Modern Essentials · 2026 Collection
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-slate-900 leading-[1.08]">
                Shop smarter with{' '}
                <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  effortless style.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Discover precision audio, modern workspace gear, everyday carry, and clean
                skincare—backed by real-time inventory, wishlist syncing, and instant order
                tracking.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-600/25 transition-all"
                >
                  Shop Collection
                  <ArrowRight size={17} />
                </Link>
                <Link
                  to="/shop?discount=true"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-semibold bg-white border border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50 transition-all"
                >
                  <Tag size={16} className="text-rose-500" />
                  Explore Deals
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200/70 max-w-md">
                <div>
                  <p className="text-xl font-extrabold text-slate-900 tabular-nums">150+</p>
                  <p className="text-xs text-slate-500">Curated Products</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-slate-900 tabular-nums">4.9★</p>
                  <p className="text-xs text-slate-500">Customer Rating</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-slate-900">Free</p>
                  <p className="text-xs text-slate-500">Shipping &gt;₹999</p>
                </div>
              </div>
            </div>

            {/* Hero Visual Showcase */}
            <div className="lg:col-span-6">
              <div className="grid grid-cols-2 gap-4 sm:gap-5">
                {heroSpotlight.length > 0 ? (
                  heroSpotlight.map((item, idx) => (
                    <Link
                      key={item._id}
                      to={`/product/${item.slug}`}
                      className={`group rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm hover:shadow-xl hover:shadow-slate-200/60 transition-all duration-300 ${
                        idx === 1 ? 'sm:translate-y-6' : ''
                      }`}
                    >
                      <div className="relative aspect-square rounded-2xl bg-white border border-slate-100 overflow-hidden p-3 mb-3.5">
                        <img
                          src={getAssetUrl(item.images?.[0]?.url)}
                          alt={item.name}
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                        />
                        {item.discountPercent > 0 && (
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-600 text-white">
                            -{item.discountPercent}%
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                        {item.brand}
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 line-clamp-1 mt-0.5 group-hover:text-indigo-600">
                        {item.name}
                      </h3>
                      <div className="flex items-baseline gap-2 mt-1.5">
                        <span className="text-base font-extrabold text-slate-900 tabular-nums">
                          {formatPrice(item.price)}
                        </span>
                        {item.originalPrice && (
                          <span className="text-xs text-slate-400 line-through tabular-nums">
                            {formatPrice(item.originalPrice)}
                          </span>
                        )}
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="col-span-2 aspect-[4/3] rounded-3xl bg-slate-100 animate-pulse" />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value Props */}
      <section className="border-b border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[
              {
                icon: Truck,
                title: 'Free Express Shipping',
                desc: 'Complimentary shipping over ₹999',
              },
              {
                icon: ShieldCheck,
                title: 'Verified Quality',
                desc: 'Curated brands with real specs',
              },
              {
                icon: CreditCard,
                title: 'COD & Demo Checkout',
                desc: 'Cash on delivery or demo pay',
              },
              {
                icon: RotateCcw,
                title: 'Easy Order Control',
                desc: 'Live tracking & instant cancel',
              },
            ].map((perk) => (
              <div
                key={perk.title}
                className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100"
              >
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-indigo-600 shrink-0 shadow-xs">
                  <perk.icon size={19} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{perk.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{perk.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-1">
              Browse Departments
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            All Categories <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/shop?category=${cat.slug}`}
              className="group bg-white border border-slate-200/80 rounded-2xl p-3.5 text-center hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-100/60 transition-all"
            >
              <div className="aspect-square rounded-xl bg-white border border-slate-100 overflow-hidden p-2 mb-3">
                {cat.image ? (
                  <img
                    src={getAssetUrl(cat.image)}
                    alt={cat.name}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-indigo-600 font-bold text-xl">
                    {cat.name.charAt(0)}
                  </div>
                )}
              </div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
                {cat.name}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">{cat.productCount || 0} items</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-1">
              Handpicked Picks
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Featured Products
            </h2>
          </div>
          <Link
            to="/shop?featured=true"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View All <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <ProductSkeleton count={8} />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featured.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
            <div className="mt-10 text-center">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl text-sm font-semibold bg-slate-900 text-white hover:bg-indigo-600 transition-colors shadow-sm"
              >
                Browse All 150+ Products <ArrowRight size={16} />
              </Link>
            </div>
          </>
        )}
      </section>

      {/* Deals Showcase */}
      {deals.length > 0 && (
        <section className="bg-slate-50/70 border-t border-b border-slate-200/70 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-bold mb-2">
                  <Tag size={13} /> Limited-Time Savings
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  Top Deals &amp; Markdowns
                </h2>
              </div>
              <Link
                to="/shop?discount=true&sort=discount"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-600 hover:text-rose-700"
              >
                Shop All Deals <ArrowRight size={16} />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {deals.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
