import { useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../../components/Loader/Loader';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import { imageUrl } from '../../utils/imageUrl';
import { formatPrice } from '../../utils/price';
import { notifyError, notifySuccess } from '../../utils/toast';

export default function Wishlist() {
  const { products, loading, remove, moveToCart } = useWishlist();
  const { refresh } = useCart();
  const [sizes, setSizes] = useState({});
  const [busy, setBusy] = useState(null);

  if (loading && !products.length) return <Loader />;
  if (!products.length) return <div className="empty-state">Your wishlist is empty.<br /><br /><Link to="/shop" className="btn btn-primary">Browse products</Link></div>;

  const move = async (p) => {
    if (p.sizes.length && !sizes[p._id]) return notifyError('Please choose a size first');
    setBusy(p._id);
    if (await moveToCart(p._id, { size: sizes[p._id] || '', quantity: 1 })) { await refresh(); notifySuccess('Moved to cart'); }
    setBusy(null);
  };

  return (
    <div className="wish-grid">
      {products.map((p) => {
        const hasOffer = p.offerPrice != null && p.offerPrice < p.price;
        const available = p.isAvailable !== false && p.inStock;
        return (
          <div className="card wish-card" key={p._id}>
            <Link to={`/product/${p._id}`} className="wc-img"><img src={imageUrl(p.images[0])} alt={p.name} loading="lazy" />{!available && <span className="p-sold">Out of stock</span>}</Link>
            <div className="wc-body">
              <Link to={`/product/${p._id}`}><h4>{p.name}</h4></Link>
              <div className="price-row"><span className="price-now">{formatPrice(hasOffer ? p.offerPrice : p.price)}</span>{hasOffer && <span className="price-old">{formatPrice(p.price)}</span>}</div>
              {p.sizes.length > 0 && (
                <div className="pd-chips sm">{p.sizes.map((s) => <button type="button" key={s} className={sizes[p._id] === s ? 'on' : ''} onClick={() => setSizes({ ...sizes, [p._id]: s })}>{s}</button>)}</div>
              )}
              <div className="form-actions">
                <button className="btn btn-primary btn-sm" disabled={!available || busy === p._id} onClick={() => move(p)}>{busy === p._id ? '…' : 'Move to cart'}</button>
                <button className="btn btn-outline btn-sm" onClick={() => remove(p._id)}>Remove</button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
