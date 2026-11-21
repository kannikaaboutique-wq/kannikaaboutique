import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Carousel from '../components/Carousel/Carousel';
import CategoryCard from '../components/CategoryCard/CategoryCard';
import ProductCard from '../components/ProductCard/ProductCard';
import Loader from '../components/Loader/Loader';
import ExclusiveSection from '../components/ExclusiveSection/ExclusiveSection';
import { getCategories } from '../api/categoryApi';
import { getProducts } from '../api/productApi';
import logo from '../assets/logo.png';
import siteConfig from '../config/siteConfig';
import './Home.css';

const highlights = [
  { icon: '✂️', color: 'var(--primary)', title: 'Custom Tailoring', text: 'Outfits stitched to your exact measurements and style.' },
  { icon: '🧵', color: 'var(--purple)', title: 'Fine Craftsmanship', text: 'Detailed embroidery and finishing on every piece.' },
  { icon: '🌸', color: 'var(--pink)', title: 'Occasion Wear', text: 'Bridal, festive and everyday elegance for every moment.' },
  { icon: '🚚', color: 'var(--green)', title: 'On-time Delivery', text: 'Ready for your special day, exactly when promised.' },
];

function Block({ loading, empty, emptyText, children }) {
  if (loading) return <Loader />;
  if (empty) return <div className="empty-state">{emptyText}</div>;
  return children;
}

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [latest, setLatest] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getCategories(), getProducts({ limit: 8 }), getProducts({ featured: true, limit: 4 })])
      .then(([c, l, f]) => { setCategories(c); setLatest(l.products); setFeatured(f.products); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      {/* <section className="hero">
        <div className="container hero-inner">
          <div className="hero-text">
            <span className="eyebrow">Boutique Fashion</span>
            <h1>{siteConfig.tagline}</h1>
            <p>Discover graceful designs, handcrafted details and timeless silhouettes made just for you.</p>
            <div className="hero-cta">
              <Link to="/shop" className="btn btn-primary">Shop Now</Link>
              <Link to="/collections" className="btn btn-outline">Browse Collections</Link>
            </div>
          </div>
          <div className="hero-art">
            <div className="hero-card"><img src={logo} alt="Kannikaa Boutique logo" /></div>
          </div>
        </div>
      </section> */}

      <section className="section">
        <div className="container">
          <Carousel />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-title"><h2>Shop by Category</h2></div>
          <Block loading={loading} empty={!categories.length} emptyText="Categories will appear here soon.">
            <div className="grid-cats">
              {categories.slice(0, 6).map((c, i) => <CategoryCard key={c._id} category={c} index={i} />)}
            </div>
            <div className="section-more"><Link to="/collections" className="btn btn-outline btn-sm">View all categories</Link></div>
          </Block>
        </div>
      </section>

      <ExclusiveSection />

      {featured.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-title"><span>Handpicked</span><h2>Featured Products</h2></div>
            <div className="grid-products">{featured.map((p) => <ProductCard key={p._id} product={p} />)}</div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container">
          <div className="section-title"><span>Just In</span><h2>New Arrivals</h2></div>
          <Block loading={loading} empty={!latest.length} emptyText="New products are coming soon ✨">
            <div className="grid-products">{latest.map((p) => <ProductCard key={p._id} product={p} />)}</div>
            <div className="section-more"><Link to="/shop" className="btn btn-primary btn-sm">View all products</Link></div>
          </Block>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-title"><span>Why Us</span><h2>The Boutique Difference</h2></div>
          <div className="highlights">
            {highlights.map((h) => (
              <div className="card highlight" key={h.title} style={{ '--c': h.color }}>
                <div className="h-icon">{h.icon}</div>
                <h3>{h.title}</h3>
                <p>{h.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
