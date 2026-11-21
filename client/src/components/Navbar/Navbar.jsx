import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import logo from '../../assets/logo.png';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { notifySuccess } from '../../utils/toast';
import './Navbar.css';

const links = [
  { to: '/', label: 'Home' },
  { to: '/collections', label: 'Collections' },
  { to: '/shop', label: 'Shop' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { count: cartCount } = useCart();
  const { count: wishCount } = useWishlist();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  const handleLogout = async () => {
    await logout();
    notifySuccess('Logged out successfully');
    navigate('/');
  };

  return (
    <>
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="nav-logo" aria-label="Kannikaa Boutique home">
          <img src={logo} alt="Kannikaa Boutique" />
        </Link>

        <button
          className={`hamburger ${open ? 'is-open' : ''}`}
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          <span /><span /><span />
        </button>

        <nav className={`nav-menu ${open ? 'open' : ''}`}>
          <ul className="nav-links">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="nav-icons">
            <Link to="/account/wishlist" className="nav-icon" aria-label="Wishlist">♡{wishCount > 0 && <i>{wishCount}</i>}</Link>
            <Link to="/cart" className="nav-icon" aria-label="Cart">🛒{cartCount > 0 && <i>{cartCount}</i>}</Link>
          </div>
          <div className="nav-auth">
            {user ? (
              <>
                <Link to="/account" className="nav-user">Hi, {user.name.split(' ')[0]}</Link>
                <button className="btn btn-outline btn-sm" onClick={handleLogout}>Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline btn-sm">Login</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
              </>
            )}
          </div>
        </nav>
      </div>
      <div className="rainbow" />
    </header>
    <div className="navbar-spacer" aria-hidden="true" />
    </>
  );
}
