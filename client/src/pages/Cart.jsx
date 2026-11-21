import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import Loader from '../components/Loader/Loader';
import { imageUrl } from '../utils/imageUrl';
import { formatPrice } from '../utils/price';
import { notifySuccess } from '../utils/toast';

export function OrderSummary({ cart, children }) {
  return (
    <aside className="card summary">
      <h3>Order Summary</h3>
      <div className="sum-row"><span>Subtotal</span><span>{formatPrice(cart.subtotal)}</span></div>
      <div className="sum-row"><span>Shipping</span><span>{cart.shippingCharge === 0 ? <b className="free">FREE</b> : formatPrice(cart.shippingCharge)}</span></div>
      {cart.amountToFreeShipping > 0 && (
        <p className="sum-hint">Add {formatPrice(cart.amountToFreeShipping)} more for free shipping (orders above {formatPrice(cart.freeShippingAbove)}).</p>
      )}
      <div className="sum-row total"><span>Total</span><span>{formatPrice(cart.totalAmount)}</span></div>
      {children}
    </aside>
  );
}

export default function Cart() {
  const { cart, loading, refresh, updateQuantity, removeItem } = useCart();
  const [busyId, setBusyId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => { refresh(); }, [refresh]); // always show live stock / prices

  const change = async (id, q) => { setBusyId(id); await updateQuantity(id, q); setBusyId(null); };
  const remove = async (id) => { setBusyId(id); if (await removeItem(id)) notifySuccess('Item removed'); setBusyId(null); };

  if (loading && !cart.items.length) return <Loader fullPage />;

  if (!cart.items.length) {
    return (
      <div className="container page-hero">
        <h1>Your Cart</h1>
        <div className="empty-state" style={{ marginTop: 28 }}>Your cart is empty.<br /><br /><Link to="/shop" className="btn btn-primary">Continue shopping</Link></div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-hero"><h1>Your Cart</h1><p>{cart.itemCount} item{cart.itemCount === 1 ? '' : 's'}</p></div>
      <div className="cart-grid">
        <div className="cart-list">
          {cart.items.map((l) => (
            <div className={`card cart-line ${l.issue ? 'has-issue' : ''}`} key={l.itemId}>
              <Link to={l.productId ? `/product/${l.productId}` : '#'} className="cl-img">
                {l.image ? <img src={imageUrl(l.image)} alt={l.name} /> : <span>?</span>}
              </Link>
              <div className="cl-info">
                <h4>{l.name}</h4>
                <p className="cl-meta">{l.size && <>Size: <b>{l.size}</b></>}{l.size && l.color && ' · '}{l.color && <>Colour: <b>{l.color}</b></>}</p>
                <div className="price-row">
                  <span className="price-now">{formatPrice(l.unitPrice)}</span>
                  {l.mrp > l.unitPrice && <span className="price-old">{formatPrice(l.mrp)}</span>}
                </div>
                {l.issue && <p className="cl-issue">⚠ {l.issue}</p>}
              </div>
              <div className="cl-side">
                <div className="qty">
                  <button onClick={() => change(l.itemId, l.quantity - 1)} disabled={busyId === l.itemId || l.quantity <= 1} aria-label="Decrease quantity">−</button>
                  <span>{l.quantity}</span>
                  <button onClick={() => change(l.itemId, l.quantity + 1)} disabled={busyId === l.itemId || l.quantity >= 10 || (l.maxQty != null && l.quantity >= l.maxQty)} aria-label="Increase quantity">+</button>
                </div>
                <strong>{formatPrice(l.lineTotal)}</strong>
                <button className="link-btn" onClick={() => remove(l.itemId)} disabled={busyId === l.itemId}>Remove</button>
              </div>
            </div>
          ))}
        </div>
        <OrderSummary cart={cart}>
          {cart.hasIssues && <p className="form-error">Fix the highlighted items to continue.</p>}
          <button className="btn btn-primary" disabled={cart.hasIssues} onClick={() => navigate('/checkout')}>Proceed to Checkout</button>
          <Link to="/shop" className="btn btn-outline" style={{ marginTop: 10 }}>Continue shopping</Link>
        </OrderSummary>
      </div>
    </div>
  );
}
