import { useEffect, useRef, useState } from 'react';
import Layout from '../components/Layout/Layout';
import Loader from '../components/Loader/Loader';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../api/categoryApi';
import { imageUrl } from '../utils/imageUrl';
import { notifyError, notifySuccess } from '../utils/toast';
import './Categories.css';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const empty = { name: '', description: '' };

export default function Categories() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [editing, setEditing] = useState(null); // category being edited
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  const load = () => getCategories().then(setItems).catch((e) => notifyError(e.message)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!file) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const reset = () => {
    setForm(empty); setFile(null); setEditing(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const onPick = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!ALLOWED.includes(f.type)) { notifyError('Only JPG, PNG or WEBP images are allowed'); e.target.value = ''; return; }
    if (f.size > 5 * 1024 * 1024) { notifyError('Image must be smaller than 5 MB'); e.target.value = ''; return; }
    setFile(f);
  };

  const startEdit = (c) => {
    setEditing(c); setForm({ name: c.name, description: c.description || '' }); setFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return notifyError('Category name is required');
    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('description', form.description.trim());
    if (file) fd.append('image', file);
    setBusy(true);
    try {
      if (editing) { await updateCategory(editing._id, fd); notifySuccess('Category updated'); }
      else { await createCategory(fd); notifySuccess('Category added'); }
      reset();
      await load();
    } catch (err) {
      notifyError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (c) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try {
      await deleteCategory(c._id);
      setItems((prev) => prev.filter((x) => x._id !== c._id));
      if (editing?._id === c._id) reset();
      notifySuccess('Category deleted');
    } catch (err) {
      notifyError(err.message);
    }
  };

  const shownImage = preview || (editing?.image ? imageUrl(editing.image) : '');

  return (
    <Layout title="Categories">
      <div className="cat-layout">
        <form className="cat-form card" onSubmit={onSubmit}>
          <h2 className="panel-title">{editing ? `Edit: ${editing.name}` : 'Add Category'}</h2>
          <div className="field"><label htmlFor="c-name">Name *</label>
            <input id="c-name" value={form.name} maxLength={60} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Bridal Wear" /></div>
          <div className="field"><label htmlFor="c-desc">Description</label>
            <textarea id="c-desc" value={form.description} maxLength={300} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short text shown on the website (optional)" style={{ minHeight: 80 }} /></div>
          <div className="field"><label htmlFor="c-img">Category image</label>
            <label htmlFor="c-img" className="cat-drop">{shownImage ? <img src={shownImage} alt="Preview" /> : <span>Click to choose an image</span>}</label>
            <input id="c-img" ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onPick} />
            <small>{editing ? 'Leave empty to keep the current image.' : 'JPG, PNG or WEBP · max 5 MB'}</small></div>
          <div className="cat-actions">
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Update Category' : 'Add Category'}</button>
            {editing && <button type="button" className="btn btn-outline" onClick={reset} disabled={busy}>Cancel</button>}
          </div>
        </form>

        <div>
          <h2 className="panel-title">All Categories ({items.length})</h2>
          {loading ? <Loader /> : !items.length ? (
            <div className="empty">No categories yet. Add your first one.</div>
          ) : (
            <div className="img-grid">
              {items.map((c) => (
                <div className="card img-card" key={c._id}>
                  {c.image ? <img src={imageUrl(c.image)} alt={c.name} loading="lazy" /> : <div className="cat-noimg">{c.name.charAt(0)}</div>}
                  <div className="cat-info"><strong>{c.name}</strong><small>{c.productCount} product{c.productCount === 1 ? '' : 's'}</small></div>
                  <div className="cat-btns">
                    <button className="btn btn-outline btn-sm" onClick={() => startEdit(c)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => onDelete(c)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
