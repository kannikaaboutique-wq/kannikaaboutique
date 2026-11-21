import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard/ProductCard';
import Loader from '../components/Loader/Loader';
import { getCategories } from '../api/categoryApi';
import { getProducts } from '../api/productApi';
import './Shop.css';

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '';
  const q = params.get('q') || '';
  const sort = params.get('sort') || 'newest';
  const offer = params.get('offer') === 'true';
  const page = Number(params.get('page')) || 1;

  const [search, setSearch] = useState(q);
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ products: [], total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '', ...changes }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  useEffect(() => { getCategories().then(setCategories).catch(() => {}); }, []);

  // debounce the search box
  useEffect(() => {
    if (search === q) return undefined;
    const t = setTimeout(() => update({ q: search.trim() }), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getProducts({ category: category || undefined, search: q || undefined, sort, offer: offer || undefined, page, limit: 12 })
      .then((d) => active && setData(d))
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [category, q, sort, offer, page]);

  const goPage = (p) => { update({ page: p > 1 ? String(p) : '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const activeCat = categories.find((c) => c.slug === category);

  return (
    <div className="container">
      <div className="page-hero">
        <h1>{activeCat ? activeCat.name : 'Shop All'}</h1>
        <p>{activeCat?.description || 'Browse the complete boutique collection.'}</p>
      </div>

      <div className="shop-chips">
        <button className={!category ? 'chip on' : 'chip'} onClick={() => update({ category: '' })}>All</button>
        {categories.map((c) => (
          <button key={c._id} className={category === c.slug ? 'chip on' : 'chip'} onClick={() => update({ category: c.slug })}>{c.name}</button>
        ))}
      </div>

      <div className="shop-bar">
        <input type="search" placeholder="Search products…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
        <select value={sort} onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })} aria-label="Sort products">
          <option value="newest">Newest first</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
        <label className="offer-toggle">
          <input type="checkbox" checked={offer} onChange={(e) => update({ offer: e.target.checked ? 'true' : '' })} /> Offers only
        </label>
        <span className="shop-count">{data.total} item{data.total === 1 ? '' : 's'}</span>
      </div>

      {loading ? <Loader /> : error ? <div className="empty-state">{error}</div> : !data.products.length ? (
        <div className="empty-state">No products found. Try another category or search.</div>
      ) : (
        <div className="grid-products shop-grid">{data.products.map((p) => <ProductCard key={p._id} product={p} />)}</div>
      )}

      {data.pages > 1 && (
        <div className="pager-user">
          <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => goPage(page - 1)}>← Prev</button>
          <span>Page {page} of {data.pages}</span>
          <button className="btn btn-outline btn-sm" disabled={page >= data.pages} onClick={() => goPage(page + 1)}>Next →</button>
        </div>
      )}
    </div>
  );
}
