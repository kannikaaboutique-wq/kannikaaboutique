import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { notifySuccess } from '../../utils/toast';

export default function AccountLayout() {
  const { user, logout } = useAuth();
  const { count: cartCount } = useCart();
  const { count: wishCount } = useWishlist();
  const navigate = useNavigate();

  const handleLogout = async () => { await logout(); notifySuccess('Logged out successfully'); navigate('/'); };
  const cls = ({ isActive }) => (isActive ? 'active' : '');

  return (
    <div className="container acc">
      <div className="page-hero"><h1>My Account</h1><p>Hello, {user.name}</p></div>
      <div className="acc-grid">
        <nav className="card acc-nav" aria-label="Account menu">
          <NavLink to="/account" end className={cls}>Overview</NavLink>
          <NavLink to="/account/profile" className={cls}>My Profile</NavLink>
          <NavLink to="/account/addresses" className={cls}>My Addresses</NavLink>
          <NavLink to="/account/orders" className={cls}>My Orders</NavLink>
          <NavLink to="/account/wishlist" className={cls}>My Wishlist{wishCount > 0 && <i>{wishCount}</i>}</NavLink>
          <NavLink to="/cart">My Cart{cartCount > 0 && <i>{cartCount}</i>}</NavLink>
          <NavLink to="/account/payments" className={cls}>Payment Details</NavLink>
          <NavLink to="/account/returns" className={cls}>Returns &amp; Exchanges</NavLink>
          <button type="button" onClick={handleLogout}>Logout</button>
        </nav>
        <section className="acc-content"><Outlet /></section>
      </div>
    </div>
  );
}
