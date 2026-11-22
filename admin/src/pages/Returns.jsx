import { useEffect, useState } from 'react';
import Layout from '../components/Layout/Layout';
import Loader from '../components/Loader/Loader';
import StatusBadge from '../components/StatusBadge/StatusBadge';
import SecureImage from '../components/SecureImage/SecureImage';
import { getReturns, updateReturn } from '../api/adminReturnApi';
import { formatDate, addressLine } from '../utils/orderStatus';
import { notifyError, notifySuccess } from '../utils/toast';
import './Commerce.css';

function RequestCard({ r, onChange }) {
  const [open, setOpen] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState(r.adminNote || '');
  const [busy, setBusy] = useState(false);

  const act = async (status, extra = {}) => {
    setBusy(true);
    try {
      onChange(await updateReturn(r._id, { status, adminNote: note, ...extra }));
      notifySuccess(`Request ${status.toLowerCase()}`);
      setRejecting(false);
    } catch (e) { notifyError(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="card od-card">
      <div className="od-head" style={{ padding: 0, boxShadow: 'none', border: 0 }}>
        <div><b>{r.requestId}</b> · <span className={`type-pill ${r.type}`}>{r.type === 'RETURN' ? 'Return' : 'Exchange'}</span>
          <small>Order {r.orderId} · {r.user?.name} · {formatDate(r.createdAt)}</small></div>
        <div className="badges"><StatusBadge status={r.status} kind="request" /><button className="btn btn-outline btn-sm" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Details'}</button></div>
      </div>
      {open && (
        <div style={{ marginTop: 14 }}>
          <dl className="kv">
            <dt>Customer</dt><dd>{r.user?.name} · {r.user?.phone || '—'} · {r.user?.email}</dd>
            <dt>Reason</dt><dd>{r.reason}</dd>
            <dt>Description</dt><dd>{r.description}</dd>
            <dt>Items</dt><dd>{r.items.map((i) => `${i.name}${i.size ? ` (${i.size})` : ''} ×${i.quantity}`).join(', ')}</dd>
            {r.rejectionReason && <><dt>Rejection reason</dt><dd className="bad-text">{r.rejectionReason}</dd></>}
          </dl>
          {r.imageFiles.length > 0 ? (
            <div className="ret-imgs">{r.imageFiles.map((f) => <SecureImage key={f} className="shot sm" endpoint={`/admin/returns/${r._id}/images/${encodeURIComponent(f)}`} alt="Customer upload" />)}</div>
          ) : <p className="muted">No images uploaded.</p>}

          {['PENDING', 'APPROVED'].includes(r.status) && (
            <>
              <div className="field" style={{ marginTop: 14 }}><label>Note to customer (optional)</label>
                <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Pickup scheduled for Monday" /></div>
              {!rejecting ? (
                <div className="form-actions">
                  {r.status === 'PENDING' && <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => act('APPROVED')}>Approve</button>}
                  {r.status === 'APPROVED' && <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => act('COMPLETED')}>Mark completed</button>}
                  <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => setRejecting(true)}>Reject</button>
                </div>
              ) : (
                <div className="reject-box">
                  <label>Reason for rejection (shown to the customer) *</label>
                  <textarea rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
                  <div className="form-actions">
                    <button className="btn btn-danger btn-sm" disabled={busy || reason.trim().length < 3} onClick={() => act('REJECTED', { rejectionReason: reason.trim() })}>Confirm rejection</button>
                    <button className="btn btn-outline btn-sm" onClick={() => setRejecting(false)}>Cancel</button>
                  </div>
                </div>
              )}
            </>
          )}
          <ul className="log" style={{ marginTop: 14 }}>
            {[...r.history].reverse().map((h, i) => <li key={i}><b>{h.status}</b><small>{formatDate(h.at)}</small>{h.note && <em>{h.note}</em>}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function Returns() {
  const [filters, setFilters] = useState({ type: '', status: 'PENDING', search: '' });
  const [q, setQ] = useState(filters);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);

  useEffect(() => { const t = setTimeout(() => { setQ(filters); setPage(1); }, 350); return () => clearTimeout(t); }, [filters]);
  useEffect(() => {
    let alive = true;
    setData(null);
    const params = { page, limit: 15 };
    Object.entries(q).forEach(([k, v]) => v.trim() && (params[k] = v.trim()));
    getReturns(params).then((d) => alive && setData(d)).catch((e) => { notifyError(e.message); alive && setData({ requests: [], pages: 0, total: 0 }); });
    return () => { alive = false; };
  }, [q, page]);

  const replace = (updated) => setData((d) => ({ ...d, requests: d.requests.map((r) => (r._id === updated._id ? updated : r)) }));
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  return (
    <Layout title="Returns & Exchanges">
      <div className="toolbar">
        <input type="search" placeholder="Order or request ID…" value={filters.search} onChange={set('search')} />
        <select value={filters.type} onChange={set('type')}><option value="">Returns &amp; exchanges</option><option value="RETURN">Returns</option><option value="EXCHANGE">Exchanges</option></select>
        <select value={filters.status} onChange={set('status')}><option value="">All statuses</option>{['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'].map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}</select>
      </div>
      {!data ? <Loader /> : !data.requests.length ? <div className="empty">No requests found.</div> : (
        <div className="stack">{data.requests.map((r) => <RequestCard key={r._id} r={r} onChange={replace} />)}</div>
      )}
      {data?.pages > 1 && (
        <div className="pager">
          <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
          <span>Page {page} of {data.pages}</span>
          <button className="btn btn-outline btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}
    </Layout>
  );
}
