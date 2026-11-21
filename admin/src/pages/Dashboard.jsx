import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout/Layout';
import Loader from '../components/Loader/Loader';
import { getCarouselImages } from '../api/carouselApi';
import { getCategories } from '../api/categoryApi';
import { getProducts } from '../api/productApi';
import { getOrderStats } from '../api/adminOrderApi';
import { imageUrl } from '../utils/imageUrl';
import { formatPrice } from '../utils/price';
import { notifyError } from '../utils/toast';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [orderStats, setOrderStats] = useState(null);

  useEffect(() => {
    Promise.all([getCarouselImages(), getCategories(), getProducts({ limit: 4 })])
      .then(([car, cats, prods]) => {
        setStats({ carousel: car.length, categories: cats.length, products: prods.total });
        setRecent(prods.products);
      })
      .catch((e) => { notifyError(e.message); setStats({ carousel: 0, categories: 0, products: 0 }); });
  }, []);

  useEffect(() => { getOrderStats().then(setOrderStats).catch((e) => notifyError(e.message)); }, []);

  if (!stats) return <Layout title="Dashboard"><Loader /></Layout>;

  const cards = [
    { to: '/carousel', icon: '🖼', n: stats.carousel, label: 'Carousel Images', c: 'var(--primary)' },
    { to: '/categories', icon: '🗂', n: stats.categories, label: 'Categories', c: 'var(--purple)' },
    { to: '/products', icon: '👗', n: stats.products, label: 'Products', c: 'var(--green)' },
  ];

  const orderCards = orderStats ? [
    { to: '/orders', icon: '🧾', n: orderStats.totalOrders, label: 'Total Orders', c: 'var(--primary)' },
    { to: '/orders', icon: '📅', n: orderStats.todaysOrders, label: "Today's Orders", c: 'var(--purple)' },
    { to: '/payments', icon: '⏳', n: orderStats.pendingPayments, label: 'Pending Payments', c: 'var(--yellow)' },
    { to: '/payments', icon: '✅', n: orderStats.verifiedPayments, label: 'Verified Payments', c: 'var(--green)' },
    { to: '/orders', icon: '⚙️', n: orderStats.processingOrders, label: 'Processing Orders', c: 'var(--primary)' },
    { to: '/orders', icon: '🚚', n: orderStats.dispatchedOrders, label: 'Dispatched Orders', c: 'var(--purple)' },
    { to: '/orders', icon: '📦', n: orderStats.deliveredOrders, label: 'Delivered Orders', c: 'var(--green)' },
    { to: '/orders', icon: '✖️', n: orderStats.cancelledOrders, label: 'Cancelled Orders', c: 'var(--pink)' },
    { to: '/orders', icon: '💰', n: formatPrice(orderStats.totalSales), label: 'Total Sales', c: 'var(--green)' },
  ] : [];

  return (
    <Layout title="Dashboard">
      <div className="page-head"><h2>Orders &amp; Sales</h2></div>
      {!orderStats ? <Loader /> : (
        <div className="stat-grid" style={{ marginBottom: 12 }}>
          {orderCards.map((s) => (
            <Link key={s.label} to={s.to} className="card stat" style={{ '--c': s.c }}>
              <div className="stat-icon">{s.icon}</div>
              <div><h3>{s.n}</h3><p>{s.label}</p></div>
            </Link>
          ))}
        </div>
      )}

      <div className="page-head section-gap"><h2>Catalogue</h2></div>
      <div className="stat-grid">
        {cards.map((s) => (
          <Link key={s.label} to={s.to} className="card stat" style={{ '--c': s.c }}>
            <div className="stat-icon">{s.icon}</div>
            <div><h3>{s.n}</h3><p>{s.label}</p></div>
          </Link>
        ))}
      </div>

      <div className="page-head section-gap">
        <h2>Recently Added Products</h2>
        <Link to="/products/new" className="btn btn-primary btn-sm">＋ Add Product</Link>
      </div>
      {!recent.length ? <div className="empty">No products yet.</div> : (
        <div className="img-grid">
          {recent.map((p) => (
            <Link key={p._id} to={`/products/${p._id}/edit`} className="card img-card">
              <img src={imageUrl(p.images[0])} alt={p.name} />
              <div className="img-foot"><small title={p.name}>{p.name}</small><strong style={{ fontSize: '.85rem' }}>{formatPrice(p.finalPrice ?? p.price)}</strong></div>
            </Link>
          ))}
        </div>
      )}
    </Layout>
  );
}
