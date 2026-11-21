import { useEffect, useState } from 'react';
import Layout from '../components/Layout/Layout';
import Loader from '../components/Loader/Loader';
import { getQrSettings, saveQrSettings } from '../api/settingsApi';
import { imageUrl } from '../utils/imageUrl';
import { checkImage } from '../utils/upload';
import { notifyError, notifySuccess } from '../utils/toast';
import './Commerce.css';

export default function PaymentSettings() {
  const [s, setS] = useState(null);
  const [form, setForm] = useState({ upiId: '', instructions: '', enabled: false });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getQrSettings().then((d) => { setS(d); setForm({ upiId: d.upiId || '', instructions: d.instructions || '', enabled: d.enabled }); })
      .catch((e) => { notifyError(e.message); setS({}); });
  }, []);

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
    if (form.enabled && !file && !s.qrImage) return notifyError('Upload a QR code before enabling UPI payment');
    const fd = new FormData();
    fd.append('upiId', form.upiId.trim());
    fd.append('instructions', form.instructions.trim());
    fd.append('enabled', String(form.enabled));
    if (file) fd.append('qrImage', file);
    setBusy(true);
    try {
      const d = await saveQrSettings(fd);
      setS(d); setFile(null);
      notifySuccess('Payment settings saved');
    } catch (err) { notifyError(err.message); } finally { setBusy(false); }
  };

  if (!s) return <Layout title="UPI QR Settings"><Loader /></Layout>;
  const shown = preview || (s.qrImage ? imageUrl(s.qrImage) : '');

  return (
    <Layout title="UPI QR Settings">
      <form className="card od-card set-form" onSubmit={submit}>
        <h3>Manual UPI payment</h3>
        <p className="muted" style={{ marginBottom: 16 }}>Customers see this QR code and your instructions at checkout, pay from any UPI app, and upload a screenshot. You verify each payment under <b>Payments</b>.</p>
        <div className="set-grid">
          <div>
            <div className="qr-preview">{shown ? <img src={shown} alt="UPI QR code" /> : <span>No QR code uploaded</span>}</div>
            <div className="field"><label htmlFor="qr">{s.qrImage ? 'Replace QR code' : 'Upload QR code'}</label>
              <input id="qr" type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} /><small>JPG, PNG or WEBP · max 5 MB</small></div>
          </div>
          <div>
            <div className="field"><label htmlFor="upi">UPI ID</label>
              <input id="upi" value={form.upiId} maxLength={80} onChange={(e) => setForm({ ...form, upiId: e.target.value })} placeholder="boutique@okbank" /></div>
            <div className="field"><label htmlFor="ins">Payment instructions</label>
              <textarea id="ins" rows={5} maxLength={1500} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} placeholder="e.g. Pay the exact amount shown. Do not close the page until you upload the screenshot." /></div>
            <label className="check-inline"><input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} /> Enable manual UPI payment at checkout</label>
            {!form.enabled && <p className="muted">While disabled, customers cannot place orders.</p>}
          </div>
        </div>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
      </form>
    </Layout>
  );
}
