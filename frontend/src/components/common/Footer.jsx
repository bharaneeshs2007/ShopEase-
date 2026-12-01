import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import Logo from './Logo';
import { useStore } from '../../context/StoreContext';

export default function Footer() {
  const { categories } = useStore();

  return (
    <footer className="bg-slate-50 border-t border-slate-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <Logo showTagline />
            <p className="text-sm text-slate-600 leading-relaxed">
              Modern curated shopping built for quality, speed, and simplicity. Every order is
              stored persistently with transparent tracking from checkout to delivery.
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck size={14} className="text-indigo-600" /> Secure Auth
              </span>
              <span className="inline-flex items-center gap-1">
                <Truck size={14} className="text-indigo-600" /> Fast Shipping
              </span>
              <span className="inline-flex items-center gap-1">
                <RefreshCw size={14} className="text-indigo-600" /> Easy Returns
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
              Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat._id}>
                  <Link
                    to={`/shop?category=${cat.slug}`}
                    className="hover:text-indigo-600 transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
              Account &amp; Orders
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/profile" className="hover:text-indigo-600 transition-colors">
                  My Profile
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-indigo-600 transition-colors">
                  Order History
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-indigo-600 transition-colors">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-indigo-600 transition-colors">
                  Shopping Cart
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
              Explore ShopEase
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/shop" className="hover:text-indigo-600 transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/shop?featured=true" className="hover:text-indigo-600 transition-colors">
                  Featured Collection
                </Link>
              </li>
              <li>
                <Link to="/shop?discount=true" className="hover:text-indigo-600 transition-colors">
                  Hot Discounts
                </Link>
              </li>
              <li>
                <Link to="/shop?sort=rating" className="hover:text-indigo-600 transition-colors">
                  Top Rated Gear
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-200 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} ShopEase Commerce. All rights reserved.</p>
          <p>
            Supports Cash on Delivery &amp; clearly labelled Demo Payment simulation for testing.
          </p>
        </div>
      </div>
    </footer>
  );
}
