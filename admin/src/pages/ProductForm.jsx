import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout/Layout';
import Loader from '../components/Loader/Loader';
import MultiImageUpload from '../components/MultiImageUpload/MultiImageUpload';
import { getCategories } from '../api/categoryApi';
import { createProduct, getProduct, updateProduct } from '../api/productApi';
import { notifyError, notifySuccess } from '../utils/toast';
import './ProductForm.css';

const SIZE_PRESETS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free Size'];
const MAX_IMAGES = 10;

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', category: '', description: '', fabric: '', colors: '', price: '', offerPrice: '', stock: '', inStock: true, featured: false });
  const [sizes, setSizes] = useState([]);
  const [customSize, setCustomSize] = useState('');
  const [existing, setExisting] = useState([]);
  const [files, setFiles] = useState([]);

  useEffect(() => {
    let alive = true;
    const jobs = [getCategories()];
    if (isEdit) jobs.push(getProduct(id));
    Promise.all(jobs)
      .then(([cats, p]) => {
        if (!alive) return;
        setCategories(cats);
        if (p) {
          setForm({
            name: p.name, category: p.category?._id || '', description: p.description || '', fabric: p.fabric || '',
            colors: (p.colors || []).join(', '), price: String(p.price), offerPrice: p.offerPrice != null ? String(p.offerPrice) : '', stock: p.stock != null ? String(p.stock) : '',
            inStock: p.inStock, featured: p.featured,
          });
          setSizes(p.sizes || []);
          setExisting(p.images || []);
        }
      })
      .catch((e) => { notifyError(e.message); if (isEdit) navigate('/products'); })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [id, isEdit, navigate]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const toggleSize = (s) => setSizes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  const addCustomSize = () => {
    const s = customSize.trim();
    if (!s) return;
    if (!sizes.includes(s)) setSizes([...sizes, s]);
    setCustomSize('');
  };

  const price = Number(form.price);
  const offer = form.offerPrice === '' ? null : Number(form.offerPrice);
  const discount = offer && price > 0 && offer < price ? Math.round((1 - offer / price) * 100) : 0;

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return notifyError('Product name is required');
    if (!form.category) return notifyError('Please choose a category');
    if (!(price > 0)) return notifyError('Enter a valid price');
    if (offer !== null && !(offer > 0 && offer < price)) return notifyError('Offer price must be less than the price');
    if (form.stock !== '' && !(Number.isInteger(Number(form.stock)) && Number(form.stock) >= 0)) return notifyError('Stock must be a whole number (0 or more)');
    if (existing.length + files.length < 1) return notifyError('Add at least one product image');

    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('category', form.category);
    fd.append('description', form.description.trim());
    fd.append('fabric', form.fabric.trim());
    fd.append('price', String(price));
    fd.append('offerPrice', offer === null ? '' : String(offer)); // empty = no offer
    fd.append('sizes', JSON.stringify(sizes));
    fd.append('colors', JSON.stringify(form.colors.split(',').map((c) => c.trim()).filter(Boolean)));
    fd.append('stock', form.stock === '' ? '' : String(Number(form.stock))); // empty = quantity not tracked
    fd.append('inStock', String(form.inStock));
    fd.append('featured', String(form.featured));
    if (isEdit) fd.append('keepImages', JSON.stringify(existing));
    files.forEach((f) => fd.append('images', f));

    setBusy(true);
    try {
      if (isEdit) await updateProduct(id, fd); else await createProduct(fd);
      notifySuccess(isEdit ? 'Product updated' : 'Product added');
      navigate('/products');
    } catch (err) {
      notifyError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Layout title={isEdit ? 'Edit Product' : 'Add Product'}><Loader /></Layout>;

  if (!categories.length) {
    return (
      <Layout title="Add Product">
        <div className="empty">You need at least one category before adding products.<br /><br />
          <Link to="/categories" className="btn btn-primary btn-sm">Add a category</Link></div>
      </Layout>
    );
  }

  return (
    <Layout title={isEdit ? 'Edit Product' : 'Add Product'}>
      <form className="pf" onSubmit={onSubmit}>
        <div className="pf-col">
          <div className="card pf-card">
            <h2 className="panel-title">Basic details</h2>
            <div className="field"><label htmlFor="p-name">Product name *</label>
              <input id="p-name" value={form.name} maxLength={120} onChange={set('name')} placeholder="e.g. Embroidered Silk Blouse" /></div>
            <div className="row-2">
              <div className="field"><label htmlFor="p-cat">Category *</label>
                <select id="p-cat" value={form.category} onChange={set('category')}>
                  <option value="">Select category</option>
                  {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select></div>
              <div className="field"><label htmlFor="p-fab">Fabric</label>
                <input id="p-fab" value={form.fabric} maxLength={80} onChange={set('fabric')} placeholder="e.g. Pure silk (optional)" /></div>
            </div>
            <div className="field"><label htmlFor="p-desc">Description</label>
              <textarea id="p-desc" value={form.description} maxLength={2000} onChange={set('description')} placeholder="Describe the product (optional)" /></div>
          </div>

          <div className="card pf-card">
            <h2 className="panel-title">Pricing</h2>
            <div className="row-2">
              <div className="field"><label htmlFor="p-price">Price (₹) *</label>
                <input id="p-price" type="number" min="1" step="1" value={form.price} onChange={set('price')} placeholder="1999" /></div>
              <div className="field"><label htmlFor="p-offer">Offer price (₹) – optional</label>
                <input id="p-offer" type="number" min="1" step="1" value={form.offerPrice} onChange={set('offerPrice')} placeholder="Leave empty for no offer" />
                {discount > 0 && <small className="pf-disc">{discount}% off will be shown on the website</small>}</div>
            </div>
          </div>

          <div className="card pf-card">
            <h2 className="panel-title">Sizes & colours</h2>
            <div className="size-chips">
              {SIZE_PRESETS.map((s) => (
                <button type="button" key={s} className={sizes.includes(s) ? 'on' : ''} onClick={() => toggleSize(s)}>{s}</button>
              ))}
              {sizes.filter((s) => !SIZE_PRESETS.includes(s)).map((s) => (
                <button type="button" key={s} className="on custom" onClick={() => toggleSize(s)} title="Click to remove">{s} ×</button>
              ))}
            </div>
            <div className="custom-size">
              <input value={customSize} maxLength={20} placeholder="Custom size (e.g. 38, 2-3 yrs)"
                onChange={(e) => setCustomSize(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomSize(); } }} />
              <button type="button" className="btn btn-outline btn-sm" onClick={addCustomSize}>Add</button>
            </div>
            <div className="field" style={{ marginTop: 18 }}><label htmlFor="p-col">Colours (comma separated, optional)</label>
              <input id="p-col" value={form.colors} onChange={set('colors')} placeholder="Red, Royal Blue, Green" /></div>
          </div>
        </div>

        <div className="pf-col">
          <MultiImageUpload existing={existing} files={files} onFilesChange={setFiles}
            onRemoveExisting={(src) => setExisting((prev) => prev.filter((x) => x !== src))} max={MAX_IMAGES} />

          <div className="card pf-card">
            <h2 className="panel-title">Status</h2>
            <div className="field"><label htmlFor="p-stock">Stock quantity</label>
              <input id="p-stock" type="number" min="0" step="1" value={form.stock} onChange={set('stock')} placeholder="Leave empty to not track quantity" />
              <small>Reduces automatically when orders are placed and returns when an order is cancelled.</small></div>
            <div className="check-row">
              <label><input type="checkbox" checked={form.inStock} onChange={set('inStock')} /> Available for sale</label>
              <label><input type="checkbox" checked={form.featured} onChange={set('featured')} /> Featured on home page</label>
            </div>
            <div className="pf-actions">
              <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : isEdit ? 'Update Product' : 'Save Product'}</button>
              <Link to="/products" className="btn btn-outline">Cancel</Link>
            </div>
          </div>
        </div>
      </form>
    </Layout>
  );
}
