import { useEffect, useState } from 'react';
import Layout from '../components/Layout/Layout';
import Loader from '../components/Loader/Loader';
import { getExclusive, saveExclusive } from '../api/settingsApi';
import { imageUrl } from '../utils/imageUrl';
import { checkImage } from '../utils/upload';
import { notifyError, notifySuccess } from '../utils/toast';
import './Commerce.css';

export default function ExclusiveManager() {
  const [s, setS] = useState(null);
  const [form, setForm] = useState({ heading: '', description: '', buttonLabel: '', redirectUrl: '', enabled: false });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);

  const fill = (d) => setForm({ heading: d.heading || '', description: d.description || '', buttonLabel: d.buttonLabel || '', redirectUrl: d.redirectUrl || '', enabled: d.enabled });
  useEffect(() => { getExclusive().then((d) => { setS(d); fill(d); }).catch((e) => { notifyError(e.message); setS({}); }); }, []);

  useEffect(() => {
    if (!file) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const p = checkImage(f);
    if (p) { notifyError(p); e.target.value = ''; return; }
    setFile(f);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (form.enabled && !file && !s.image) return notifyError('Upload an image before enabling the section');
    if (form.buttonLabel.trim() && !form.redirectUrl.trim()) return notifyError('Add a redirect URL for the button');
    if (form.redirectUrl.trim() && !/^(https?:\/\/\S+|\/(?!\/)\S*)$/i.test(form.redirectUrl.trim())) return notifyError('Redirect URL must start with http://, https:// or /');
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, typeof v === 'string' ? v.trim() : String(v)));
    if (file) fd.append('image', file);
    setBusy(true);
    try {
      const d = await saveExclusive(fd);
      setS(d); fill(d); setFile(null);
      notifySuccess('Exclusive Kannikaa section saved');
    } catch (err) { notifyError(err.message); } finally { setBusy(false); }
  };

  if (!s) return <Layout title="Exclusive Kannikaa"><Loader /></Layout>;
  const shown = preview || (s.image ? imageUrl(s.image) : '');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <Layout title="Exclusive Kannikaa">
      <form className="card od-card set-form" onSubmit={submit}>
        <h3>Homepage promotional section</h3>
        <p className="muted" style={{ marginBottom: 16 }}>Shown on the website directly below “Shop by Category”. It is hidden whenever it is disabled.</p>
        <div className="set-grid">
          <div>
            <div className="qr-preview wide">{shown ? <img src={shown} alt="Promotional" /> : <span>No image uploaded</span>}</div>
            <div className="field"><label htmlFor="ex-img">{s.image ? 'Replace image' : 'Upload image'}</label>
              <input id="ex-img" type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} /><small>JPG, PNG or WEBP · max 5 MB</small></div>
          </div>
          <div>
            <div className="field"><label htmlFor="ex-h">Heading</label><input id="ex-h" maxLength={100} value={form.heading} onChange={set('heading')} /></div>
            <div className="field"><label htmlFor="ex-d">Description</label><textarea id="ex-d" rows={4} maxLength={500} value={form.description} onChange={set('description')} /></div>
            <div className="row-2">
              <div className="field"><label htmlFor="ex-b">Button label</label><input id="ex-b" maxLength={30} value={form.buttonLabel} onChange={set('buttonLabel')} placeholder="Shop now" /></div>
              <div className="field"><label htmlFor="ex-u">Redirect URL</label><input id="ex-u" maxLength={500} value={form.redirectUrl} onChange={set('redirectUrl')} placeholder="/shop or https://…" /></div>
            </div>
            <label className="check-inline"><input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} /> Show this section on the website</label>
          </div>
        </div>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save section'}</button>
      </form>
    </Layout>
  );
}
