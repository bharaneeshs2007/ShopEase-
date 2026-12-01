import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { cartAPI, categoriesAPI, wishlistAPI } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { useAuth } from './AuthContext';

const emptyCart = {
  items: [],
  summary: {
    itemCount: 0,
    subtotal: 0,
    originalSubtotal: 0,
    discountSavings: 0,
    shippingPrice: 0,
    taxPrice: 0,
    totalPrice: 0,
    freeShippingThreshold: 999,
    amountToFreeShipping: 999,
  },
};

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState(emptyCart);
  const [wishlist, setWishlist] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const refreshCategories = useCallback(async () => {
    try {
      const data = await categoriesAPI.getAll();
      setCategories(data.categories || []);
    } catch {
      // Handled gracefully in UI
    }
  }, []);

  const refreshCartAndWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(emptyCart);
      setWishlist([]);
      return;
    }
    try {
      const [cartData, wishlistData] = await Promise.all([cartAPI.get(), wishlistAPI.get()]);
      setCart(cartData.cart || emptyCart);
      setWishlist(wishlistData.products || []);
    } catch {
      // Keep current state cleanly
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCategories();
  }, [refreshCategories]);

  useEffect(() => {
    refreshCartAndWishlist();
  }, [refreshCartAndWishlist]);

  const addToCart = async (productId, quantity = 1, { openDrawer = true } = {}) => {
    setCartLoading(true);
    try {
      const data = await cartAPI.add(productId, quantity);
      setCart(data.cart || emptyCart);
      toast.success(data.message || 'Added to cart');
      if (openDrawer) setCartDrawerOpen(true);
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    } finally {
      setCartLoading(false);
    }
  };

  const updateCartQuantity = async (productId, quantity) => {
    setCartLoading(true);
    try {
      const data = await cartAPI.updateItem(productId, quantity);
      setCart(data.cart || emptyCart);
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    } finally {
      setCartLoading(false);
    }
  };

  const removeFromCart = async (productId) => {
    setCartLoading(true);
    try {
      const data = await cartAPI.removeItem(productId);
      setCart(data.cart || emptyCart);
      toast.success('Removed from cart');
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    } finally {
      setCartLoading(false);
    }
  };

  const clearCart = async () => {
    setCartLoading(true);
    try {
      const data = await cartAPI.clear();
      setCart(data.cart || emptyCart);
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    } finally {
      setCartLoading(false);
    }
  };

  const toggleWishlist = async (productId) => {
    try {
      const data = await wishlistAPI.toggle(productId);
      setWishlist(data.products || []);
      toast.success(data.message);
      return data.inWishlist;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    }
  };

  const moveWishlistToCart = async (productId) => {
    setCartLoading(true);
    try {
      const data = await wishlistAPI.moveToCart(productId);
      setWishlist(data.products || []);
      setCart(data.cart || emptyCart);
      toast.success(data.message);
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    } finally {
      setCartLoading(false);
    }
  };

  const isInWishlist = (productId) => wishlist.some((p) => p._id === productId);

  const getCartQuantity = (productId) => {
    const match = cart.items.find((i) => i.product?._id === productId);
    return match ? match.quantity : 0;
  };

  return (
    <StoreContext.Provider
      value={{
        categories,
        cart,
        wishlist,
        cartLoading,
        cartDrawerOpen,
        setCartDrawerOpen,
        refreshCategories,
        refreshCartAndWishlist,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        moveWishlistToCart,
        isInWishlist,
        getCartQuantity,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
