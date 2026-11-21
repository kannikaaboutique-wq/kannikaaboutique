import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import * as api from '../api/wishlistApi';
import { notifyError, notifyInfo, notifySuccess } from '../utils/toast';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState({ products: [], ids: [] });
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) { setData({ products: [], ids: [] }); return; }
    setLoading(true);
    try { setData(await api.getWishlist()); } catch (e) { notifyError(e.message); } finally { setLoading(false); }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const has = (id) => data.ids.includes(String(id));

  const toggle = async (productId) => {
    if (!user) {
      notifyInfo('Please login to use your wishlist');
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    try {
      if (has(productId)) { setData(await api.removeFromWishlist(productId)); notifySuccess('Removed from wishlist'); }
      else { setData(await api.addToWishlist(productId)); notifySuccess('Added to wishlist'); }
    } catch (e) { notifyError(e.message); }
  };

  const remove = async (productId) => {
    try { setData(await api.removeFromWishlist(productId)); } catch (e) { notifyError(e.message); }
  };

  const moveToCart = async (productId, body) => {
    try { setData(await api.moveWishlistToCart(productId, body)); return true; } catch (e) { notifyError(e.message); return false; }
  };

  return (
    <WishlistContext.Provider value={{ ...data, count: data.ids.length, loading, has, toggle, remove, moveToCart, refresh }}>
      {children}
    </WishlistContext.Provider>
  );
}

export const useWishlist = () => useContext(WishlistContext);
