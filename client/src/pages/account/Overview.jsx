import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../../components/Loader/Loader';
import StatusBadge from '../../components/StatusBadge/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { getMyOrders } from '../../api/orderApi';
import { getAddresses } from '../../api/addressApi';
import { formatPrice } from '../../utils/price';
import { formatDate } from '../../utils/orderStatus';
import { notifyError } from '../../utils/toast';

export default function Overview() {
  const { user } = useAuth();
  const { count: cartCount } = useCart();
  const { count: wishCount } = useWishlist();
  const [orders, setOrders] = useState(null);
  const [total, setTotal] = useState(0);
  const [addrCount, setAddrCount] = useState(0);

  useEffect(() => {
    Promise.all([getMyOrders({ limit: 3 }), getAddresses()])
      .then(([o, a]) => { setOrders(o.orders); setTotal(o.total); setAddrCount(a.length); })
      .catch((e) => { notifyError(e.message); setOrders([]); });
  }, []);

  if (!orders) return <Loader />;

  const tiles = [
    { to: '/account/orders', n: total, label: 'Orders' },
    { to: '/cart', n: cartCount, label: 'In cart' },
    { to: '/account/wishlist', n: wishCount, label: 'Wishlist' },
    { to: '/account/addresses', n: addrCount, label: 'Addresses' },
  ];

  return (
    <>
      <div className="card acc-card">
        <h3>Profile</h3>
        <p><b>{user.name}</b></p>
        <p className="muted">{user.email}{user.phone && ` · ${user.phone}`}</p>
        <Link to="/account/profile" className="btn btn-outline btn-sm" style={{ marginTop: 10 }}>Edit profile</Link>
      </div>
      <div className="acc-tiles">
        {tiles.map((t) => <Link key={t.label} to={t.to} className="card acc-tile"><strong>{t.n}</strong><span>{t.label}</span></Link>)}
      </div>
      <div className="card acc-card">
        <h3>Recent orders</h3>
        {!orders.length ? <p className="muted">You have not placed any orders yet. <Link to="/shop">Start shopping</Link></p> : (
          <div className="mini-orders">
            {orders.map((o) => (
              <Link key={o._id} to={`/account/orders/${o._id}`} className="mini-order">
                <div><b>{o.orderId}</b><small>{formatDate(o.createdAt)}</small></div>
                <StatusBadge status={o.orderStatus} />
                <strong>{formatPrice(o.totalAmount)}</strong>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
