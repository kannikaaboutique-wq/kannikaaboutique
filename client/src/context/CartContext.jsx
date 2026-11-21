import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import * as cartApi from '../api/cartApi';
import { notifyError, notifyInfo } from '../utils/toast';

const CartContext = createContext(null);
const EMPTY = { items: [], itemCount: 0, subtotal: 0, shippingCharge: 0, totalAmount: 0, hasIssues: false, freeShippingAbove: 1999, shippingFee: 70, amountToFreeShipping: 0 };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [cart, setCart] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) { setCart(EMPTY); return EMPTY; }
    setLoading(true);
    try {
      const c = await cartApi.getCart();
      setCart(c);
      return c;
    } catch (e) {
      notifyError(e.message);
      return EMPTY;
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const needLogin = () => {
    notifyInfo('Please login to continue');
    navigate('/login', { state: { from: location.pathname + location.search } });
  };

  // Each action returns true on success so callers can show their own messages.
  const run = async (fn) => {
    if (!user) { needLogin(); return false; }
    try { setCart(await fn()); return true; } catch (e) { notifyError(e.message); return false; }
  };

  const value = {
    cart, loading, refresh,
    count: cart.itemCount,
    addToCart: (data) => run(() => cartApi.addCartItem(data)),
    updateQuantity: (itemId, q) => run(() => cartApi.updateCartItem(itemId, q)),
    removeItem: (itemId) => run(() => cartApi.removeCartItem(itemId)),
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
