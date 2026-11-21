import { NavLink } from 'react-router-dom';
import logo from '../../assets/logo.png';
import './Sidebar.css';

export default function Sidebar({ open, onClose }) {
  return (
    <>
      <div className={`sb-backdrop ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="rainbow" />
        <div className="sb-logo"><img src={logo} alt="Kannikaa Boutique" /></div>
        <nav className="sb-nav">
          <NavLink to="/" end onClick={onClose}><span>▦</span> Dashboard</NavLink>
          <NavLink to="/orders" onClick={onClose}><span>🧾</span> Orders</NavLink>
          <NavLink to="/payments" onClick={onClose}><span>💳</span> Payments</NavLink>
          <NavLink to="/returns" onClick={onClose}><span>↩️</span> Returns</NavLink>
          <NavLink to="/carousel" onClick={onClose}><span>🖼</span> Carousel</NavLink>
          <NavLink to="/categories" onClick={onClose}><span>🗂</span> Categories</NavLink>
          <NavLink to="/products" onClick={onClose}><span>👗</span> Products</NavLink>
          <NavLink to="/exclusive" onClick={onClose}><span>✨</span> Exclusive Kannikaa</NavLink>
          <NavLink to="/payment-settings" onClick={onClose}><span>📲</span> UPI QR Settings</NavLink>
        </nav>
        <div className="sb-foot">Admin Panel</div>
      </aside>
    </>
  );
}
