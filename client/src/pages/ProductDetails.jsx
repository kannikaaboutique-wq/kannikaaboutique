import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Loader from '../components/Loader/Loader';
import WishlistButton from '../components/WishlistButton/WishlistButton';
import { useCart } from '../context/CartContext';
import { notifyError, notifySuccess } from '../utils/toast';
import ProductCard from '../components/ProductCard/ProductCard';
import { getProduct, getProducts } from '../api/productApi';
import { imageUrl } from '../utils/imageUrl';
import { formatPrice } from '../utils/price';
import siteConfig from '../config/siteConfig';
import './ProductDetails.css';

export default function ProductDetails() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const { addToCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    let alive = true;
    setLoading(true); setError(''); setActive(0); setSize(''); setColor(''); setQty(1); setRelated([]);
    getProduct(id)
      .then((p) => {
        if (!alive) return;
        setProduct(p);
        if (p.category?._id) {
          getProducts({ category: p.category._id, limit: 5 })
            .then((d) => alive && setRelated(d.products.filter((x) => x._id !== p._id).slice(0, 4)))
            .catch(() => {});
        }
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [id]);

  if (loading) return <Loader fullPage />;
  if (error || !product) {
    return (
      <div className="container page-hero">
        <h1>Product not found</h1><p>{error}</p>
        <p style={{ marginTop: 20 }}><Link to="/shop" className="btn btn-primary">Back to Shop</Link></p>
      </div>
    );
  }

  const imgs = product.images;
  const hasOffer = product.offerPrice != null && product.offerPrice < product.price;
  const available = product.isAvailable !== false && product.inStock;
  const maxQty = Math.min(10, product.stock != null ? product.stock : 10);

  const addNow = async (goCheckout) => {
    if (product.sizes.length > 0 && !size) return notifyError('Please select a size');
    setAdding(true);
    const ok = await addToCart({ productId: product._id, size, color, quantity: qty });
    setAdding(false);
    if (!ok) return;
    if (goCheckout) navigate('/cart');
    else notifySuccess('Added to cart');
  };

  const move = (d) => setActive((i) => (i + d + imgs.length) % imgs.length);
  const msg = `Hi ${siteConfig.name}, I'm interested in "${product.name}"${size ? ` (Size: ${size})` : ''}${color ? ` (Colour: ${color})` : ''} – ${formatPrice(hasOffer ? product.offerPrice : product.price)}.`;

  return (
    <div className="container pd">
      <nav className="crumbs">
        <Link to="/">Home</Link> / <Link to="/shop">Shop</Link>
        {product.category && <> / <Link to={`/shop?category=${product.category.slug}`}>{product.category.name}</Link></>}
      </nav>

      <div className="pd-grid">
        <div className="pd-gallery">
          <div className="pd-main">
            <img src={imageUrl(imgs[active])} alt={product.name} />
            {imgs.length > 1 && (
              <>
                <button className="pd-arrow l" onClick={() => move(-1)} aria-label="Previous image">‹</button>
                <button className="pd-arrow r" onClick={() => move(1)} aria-label="Next image">›</button>
              </>
            )}
            {hasOffer && <span className="badge badge-offer pd-off">{product.discountPercent}% OFF</span>}
          </div>
          {imgs.length > 1 && (
            <div className="pd-thumbs">
              {imgs.map((src, i) => (
                <button key={src} className={i === active ? 'on' : ''} onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`}>
                  <img src={imageUrl(src)} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pd-info">
          {product.category && <span className="pd-cat">{product.category.name}</span>}
          <h1>{product.name}</h1>
          <div className="price-row pd-price">
            <span className="price-now">{formatPrice(hasOffer ? product.offerPrice : product.price)}</span>
            {hasOffer && <><span className="price-old">{formatPrice(product.price)}</span><span className="badge badge-offer">Save {formatPrice(product.price - product.offerPrice)}</span></>}
          </div>
          <p className="pd-stock">{available ? <span className="badge badge-ok">In stock</span> : <span className="badge badge-out">Out of stock</span>}</p>

          {product.sizes.length > 0 && (
            <div className="pd-opt">
              <h4>Size</h4>
              <div className="pd-chips">
                {product.sizes.map((s) => <button key={s} className={size === s ? 'on' : ''} onClick={() => setSize(size === s ? '' : s)}>{s}</button>)}
              </div>
            </div>
          )}
          {product.colors.length > 0 && (
            <div className="pd-opt">
              <h4>Colour</h4>
              <div className="pd-chips">
                {product.colors.map((c) => <button key={c} className={color === c ? 'on' : ''} onClick={() => setColor(color === c ? '' : c)}>{c}</button>)}
              </div>
            </div>
          )}
          {product.fabric && <p className="pd-meta"><strong>Fabric:</strong> {product.fabric}</p>}
          {product.description && <p className="pd-desc">{product.description}</p>}

          {available && (
            <div className="pd-opt">
              <h4>Quantity</h4>
              <div className="qty">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">−</button>
                <span>{qty}</span>
                <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} aria-label="Increase quantity">+</button>
              </div>
            </div>
          )}

          <div className="pd-cta pd-shop">
            <button type="button" className="btn btn-primary" disabled={!available || adding} onClick={() => addNow(false)}>{adding ? 'Adding…' : 'Add to Cart'}</button>
            <button type="button" className="btn btn-outline" disabled={!available || adding} onClick={() => addNow(true)}>Buy Now</button>
            <WishlistButton productId={product._id} withLabel className="inline" />
          </div>

          <div className="pd-cta">
            <a className="btn btn-whatsapp" target="_blank" rel="noreferrer" href={`https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent(msg)}`}>Enquire on WhatsApp</a>
            <Link to="/contact" className="btn btn-outline">Visit Store</Link>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section">
          <div className="section-title"><span>More like this</span><h2>Related Products</h2></div>
          <div className="grid-products">{related.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        </section>
      )}
    </div>
  );
}
