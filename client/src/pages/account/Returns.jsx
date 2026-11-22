import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Loader from '../../components/Loader/Loader';
import StatusBadge from '../../components/StatusBadge/StatusBadge';
import SecureImage from '../../components/SecureImage/SecureImage';
import { getMyOrders } from '../../api/orderApi';
import { createReturn, getMyReturns, getReturnOptions } from '../../api/returnApi';
import { formatDate } from '../../utils/orderStatus';
import { checkImage } from '../../utils/upload';
import { notifyError, notifySuccess } from '../../utils/toast';

const MAX_IMAGES = 5;

export default function Returns() {
  const [params] = useSearchParams();
  const [requests, setRequests] = useState(null);
  const [orders, setOrders] = useState([]);
  const [options, setOptions] = useState({ reasons: [], windowDays: 7, photoReasons: [] });
  const [showForm, setShowForm] = useState(Boolean(params.get('order')));
  const [form, setForm] = useState({ orderId: params.get('order') || '', type: 'EXCHANGE', reason: '', description: '' });
  const [picked, setPicked] = useState([]); // order item ids
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = () => getMyReturns().then((d) => setRequests(d.requests)).catch((e) => { notifyError(e.message); setRequests([]); });

  useEffect(() => {
    load();
    getReturnOptions().then(setOptions).catch(() => {});
    getMyOrders({ limit: 50 }).then((d) => setOrders(d.orders)).catch(() => {});
  }, []);

  // Delivered orders still inside the return window
  const eligible = useMemo(
    () => orders.filter((o) => o.orderStatus === 'DELIVERED' && o.deliveredAt && Date.now() - new Date(o.deliveredAt).getTime() <= options.windowDays * 86400000),
    [orders, options.windowDays]
  );
  const order = eligible.find((o) => o._id === form.orderId);

  useEffect(() => { setPicked(order ? order.items.map((i) => i._id) : []); }, [form.orderId, order?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const onFiles = (e) => {
    const chosen = Array.from(e.target.files || []);
    for (const f of chosen) { const p = checkImage(f); if (p) { notifyError(p); e.target.value = ''; return; } }
    if (chosen.length > MAX_IMAGES) { notifyError(`You can upload up to ${MAX_IMAGES} images`); e.target.value = ''; return; }
    setFiles(chosen);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.orderId) return notifyError('Choose an order');
    if (!picked.length) return notifyError('Select at least one item');
    if (!form.reason) return notifyError('Select a reason');
    if (form.description.trim().length < 5) return notifyError('Please describe the issue');
    if (options.photoReasons.includes(form.reason) && !files.length) return notifyError('Please upload at least one photo for this reason');

    const fd = new FormData();
    fd.append('orderId', form.orderId);
    fd.append('type', form.type);
    fd.append('reason', form.reason);
    fd.append('description', form.description.trim());
    fd.append('items', JSON.stringify(picked));
    files.forEach((f) => fd.append('images', f));
    setBusy(true);
    try {
      await createReturn(fd);
      notifySuccess('Request submitted');
      setShowForm(false); setFiles([]); setForm({ orderId: '', type: 'EXCHANGE', reason: '', description: '' });
      load();
    } catch (err) { notifyError(err.message); } finally { setBusy(false); }
  };

  if (!requests) return <Loader />;

  return (
    <>
      <div className="card acc-card">
        <div className="acc-head"><h3>Returns &amp; Exchanges</h3>{!showForm && <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>＋ New request</button>}</div>
        <p className="muted">Available within {options.windowDays} days of delivery. Items must be unused, unwashed, with original tags &amp; bill. Not available on sale items, lingerie, earrings, accessories or stitched/custom orders. See our <a href="/refund-policy">Refund &amp; Exchange Policy</a>.</p>

        {showForm && (
          <form className="ret-form" onSubmit={submit} noValidate>
            {!eligible.length ? <p className="form-error">You have no delivered orders within the {options.windowDays}-day window.</p> : (
              <>
                <div className="field"><label htmlFor="r-order">Order *</label>
                  <select id="r-order" value={form.orderId} onChange={(e) => setForm({ ...form, orderId: e.target.value })}>
                    <option value="">Select an order</option>
                    {eligible.map((o) => <option key={o._id} value={o._id}>{o.orderId} · delivered {formatDate(o.deliveredAt, false)}</option>)}
                  </select></div>
                {order && (
                  <div className="field"><label>Items *</label>
                    {order.items.map((i) => (
                      <label key={i._id} className="check-inline"><input type="checkbox" checked={picked.includes(i._id)} onChange={(e) => setPicked(e.target.checked ? [...picked, i._id] : picked.filter((x) => x !== i._id))} /> {i.name}{i.size && ` (Size ${i.size})`} × {i.quantity}</label>
                    ))}</div>
                )}
                <div className="field"><label>Request type *</label>
                  <div className="radio-row">
                    {[['EXCHANGE', 'Exchange'], ['RETURN', 'Return']].map(([v, l]) => (
                      <label key={v}><input type="radio" name="rtype" checked={form.type === v} onChange={() => setForm({ ...form, type: v })} /> {l}</label>
                    ))}
                  </div></div>
                <div className="field"><label htmlFor="r-reason">Reason *</label>
                  <select id="r-reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}>
                    <option value="">Select a reason</option>
                    {options.reasons.map((r) => <option key={r}>{r}</option>)}
                  </select></div>
                <div className="field"><label htmlFor="r-desc">Description *</label>
                  <textarea id="r-desc" rows={3} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                <div className="field"><label htmlFor="r-img">Supporting photos {options.photoReasons.includes(form.reason) ? '*' : '(optional)'}</label>
                  <input id="r-img" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onFiles} />
                  <small>Up to {MAX_IMAGES} images · JPG, PNG or WEBP · max 5 MB each{files.length > 0 && ` · ${files.length} selected`}</small></div>
                <div className="form-actions">
                  <button className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Submitting…' : 'Submit request'}</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)} disabled={busy}>Cancel</button>
                </div>
              </>
            )}
          </form>
        )}
      </div>

      {!requests.length ? <div className="empty-state">You have not made any requests.</div> : requests.map((r) => (
        <div className="card acc-card" key={r._id}>
          <div className="oc-head">
            <div><b>{r.requestId}</b><small>{r.type === 'RETURN' ? 'Return' : 'Exchange'} · Order {r.orderId} · {formatDate(r.createdAt)}</small></div>
            <StatusBadge status={r.status} kind="request" />
          </div>
          <p><b>Reason:</b> {r.reason}</p>
          <p className="muted">{r.description}</p>
          <p className="muted">Items: {r.items.map((i) => `${i.name}${i.size ? ` (${i.size})` : ''}`).join(', ')}</p>
          {r.status === 'REJECTED' && r.rejectionReason && <p className="form-error">Rejected: {r.rejectionReason}</p>}
          {r.adminNote && r.status !== 'REJECTED' && <p className="notice notice-warn" style={{ marginTop: 8 }}>Note from boutique: {r.adminNote}</p>}
          {r.imageFiles.length > 0 && <div className="ret-imgs">{r.imageFiles.map((f) => <SecureImage key={f} className="shot-thumb sm" endpoint={`/returns/${r._id}/images/${encodeURIComponent(f)}`} alt="Supporting" />)}</div>}
        </div>
      ))}
    </>
  );
}
