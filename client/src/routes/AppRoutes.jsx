import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ProtectedRoute from '../components/ProtectedRoute/ProtectedRoute';
import Home from '../pages/Home';
import Collections from '../pages/Collections';
import Shop from '../pages/Shop';
import ProductDetails from '../pages/ProductDetails';
import About from '../pages/About';
import Contact from '../pages/Contact';
import Login from '../pages/Login';
import Register from '../pages/Register';
import Cart from '../pages/Cart';
import Checkout from '../pages/Checkout';
import AccountLayout from '../pages/account/AccountLayout';
import Overview from '../pages/account/Overview';
import Profile from '../pages/account/Profile';
import Addresses from '../pages/account/Addresses';
import Orders from '../pages/account/Orders';
import OrderDetails from '../pages/account/OrderDetails';
import Wishlist from '../pages/account/Wishlist';
import Payments from '../pages/account/Payments';
import Returns from '../pages/account/Returns';
import RefundPolicy from '../pages/legal/RefundPolicy';
import Terms from '../pages/legal/Terms';
import PrivacyPolicy from '../pages/legal/PrivacyPolicy';
import NotFound from '../pages/NotFound';

// Logged-in users shouldn't see the login/register pages
const GuestOnly = ({ children }) => {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : children;
};

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/collections" element={<Collections />} />
      <Route path="/shop" element={<Shop />} />
      <Route path="/product/:id" element={<ProductDetails />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
      <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
      <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
      <Route path="/wishlist" element={<Navigate to="/account/wishlist" replace />} />
      <Route path="/account" element={<ProtectedRoute><AccountLayout /></ProtectedRoute>}>
        <Route index element={<Overview />} />
        <Route path="profile" element={<Profile />} />
        <Route path="addresses" element={<Addresses />} />
        <Route path="orders" element={<Orders />} />
        <Route path="orders/:id" element={<OrderDetails />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="payments" element={<Payments />} />
        <Route path="returns" element={<Returns />} />
      </Route>
      <Route path="/refund-policy" element={<RefundPolicy />} />
      <Route path="/terms-and-conditions" element={<Terms />} />
      <Route path="/privacy-policy" element={<PrivacyPolicy />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
