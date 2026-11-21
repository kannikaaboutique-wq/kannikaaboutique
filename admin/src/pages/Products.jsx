import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout/Layout';
import Loader from '../components/Loader/Loader';
import { getProducts, deleteProduct } from '../api/productApi';
import { getCategories } from '../api/categoryApi';
import { imageUrl } from '../utils/imageUrl';
import { formatPrice } from '../utils/price';
import { notifyError, notifySuccess } from '../utils/toast';
import './Products.css';

export default function Products() {
  const [data, setData] = useState({ products: [], total: 0, pages: 0 });
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [reload, setReload] = useState(0);

  useEffect(() => { getCategories().then(setCategories).catch(() => {}); }, []);

  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getProducts({ category: category || undefined, search: query || undefined, page, limit: 12 })
      .then((d) => alive && setData(d))
      .catch((e) => alive && notifyError(e.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [category, query, page, reload]);

  const onDelete = async (p) => {
    if (!window.confirm(`Delete "${p.name}" and its images permanently?`)) return;
    setDeleting(p._id);
    try {
      await deleteProduct(p._id);
      notifySuccess('Product deleted');
      if (data.products.length === 1 && page > 1) setPage(page - 1);
      else setReload((n) => n + 1);
    } catch (err) {
      notifyError(err.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <Layout title="Products">
      <div className="page-head">
        <h2>All Products ({data.total})</h2>
        <Link to="/products/new" className="btn btn-primary btn-sm">＋ Add Product</Link>
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Search by name…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
      </div>

      {loading ? <Loader /> : !data.products.length ? (
        <div className="empty">No products found. {!query && !category && 'Click “Add Product” to create one.'}</div>
      ) : (
        <div className="prod-grid">
          {data.products.map((p) => {
            const hasOffer = p.offerPrice != null && p.offerPrice < p.price;
            return (
              <div className="card prod-card" key={p._id}>
                <div className="prod-img">
                  <img src={imageUrl(p.images[0])} alt={p.name} loading="lazy" />
                  <div className="prod-badges">
                    {hasOffer && <span className="badge badge-offer">{p.discountPercent}% OFF</span>}
                    {p.featured && <span className="badge badge-feat">Featured</span>}
                    {(!p.inStock || p.stock === 0) && <span className="badge badge-out">Out of stock</span>}
                  </div>
                  <span className="prod-count">{p.images.length} 🖼</span>
                </div>
                <div className="prod-body">
                  <small>{p.category?.name || '—'}</small>
                  <h3>{p.name}</h3>
                  <div className="price-row">
                    <span className="price-now">{formatPrice(hasOffer ? p.offerPrice : p.price)}</span>
                    {hasOffer && <span className="price-old">{formatPrice(p.price)}</span>}
                  </div>
                  {p.stock != null && <p className="prod-sizes">Stock: <b>{p.stock}</b></p>}
                  {p.sizes.length > 0 && <p className="prod-sizes">{p.sizes.join(' · ')}</p>}
                </div>
                <div className="prod-btns">
                  <Link to={`/products/${p._id}/edit`} className="btn btn-outline btn-sm">Edit</Link>
                  <button className="btn btn-danger btn-sm" onClick={() => onDelete(p)} disabled={deleting === p._id}>{deleting === p._id ? '…' : 'Delete'}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {data.pages > 1 && (
        <div className="pager">
          <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
          <span>Page {page} of {data.pages}</span>
          <button className="btn btn-outline btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}
    </Layout>
  );
}
