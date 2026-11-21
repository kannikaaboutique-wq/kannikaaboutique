import { useEffect, useState } from 'react';
import CategoryCard from '../components/CategoryCard/CategoryCard';
import Loader from '../components/Loader/Loader';
import { getCategories } from '../api/categoryApi';
import './Collections.css';

export default function Collections() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getCategories().then(setCategories).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="container">
      <div className="page-hero">
        <h1>Our Collections</h1>
        <p>Choose a category to explore our latest designs.</p>
      </div>
      <div className="col-wrap">
        {loading ? <Loader /> : error ? <div className="empty-state">{error}</div> : !categories.length ? (
          <div className="empty-state">Collections will be added soon.</div>
        ) : (
          <div className="col-grid">
            {categories.map((c, i) => (
              <div key={c._id}>
                <CategoryCard category={c} index={i} />
                {c.description && <p className="col-desc">{c.description}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
