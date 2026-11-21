import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout/Layout';
import Loader from '../components/Loader/Loader';
import StatusBadge from '../components/StatusBadge/StatusBadge';
import { getPayments } from '../api/adminOrderApi';
import { formatDate } from '../utils/orderStatus';
import { formatPrice } from '../utils/price';
import { notifyError } from '../utils/toast';
import './Commerce.css';

const TABS = [['PENDING', 'Waiting for verification'], ['REJECTED', 'Rejected'], ['VERIFIED', 'Verified'], ['ALL', 'All']];

export default function Payments() {
  const [tab, setTab] = useState('PENDING');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);

  useEffect(() => { const t = setTimeout(() => { setQ(search.trim()); setPage(1); }, 350); return () => clearTimeout(t); }, [search]);

  useEffect(() => {
    let alive = true;
    setData(null);
    getPayments({ paymentStatus: tab, search: q || undefined, page, limit: 15 })
      .then((d) => alive && setData(d))
      .catch((e) => { notifyError(e.message); alive && setData({ orders: [], total: 0, pages: 0 }); });
    return () => { alive = false; };
  }, [tab, q, page]);

  return (
    <Layout title="Payment Verification">
      <div className="tabs">
        {TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setPage(1); }}>{l}</button>)}
      </div>
      <div className="toolbar"><input type="search" placeholder="Order ID, customer or mobile…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>

      {!data ? <Loader /> : !data.orders.length ? <div className="empty">{tab === 'PENDING' ? 'No payments are waiting for verification 🎉' : 'Nothing found.'}</div> : (
        <div className="pay-list">
          {data.orders.map((o) => (
            <div className="card pay-row" key={o._id}>
              <div><b>{o.orderId}</b><small>{formatDate(o.createdAt)}</small></div>
              <div>{o.customer.name}<small>{o.customer.mobile}</small></div>
              <div><b>{formatPrice(o.totalAmount)}</b><small>{o.paymentReference ? `Ref: ${o.paymentReference}` : 'No reference'}</small></div>
              <StatusBadge status={o.paymentStatus} kind="payment" />
              <Link to={`/orders/${o._id}`} className="btn btn-primary btn-sm">{o.paymentStatus === 'PENDING' ? 'Review' : 'Open'}</Link>
            </div>
          ))}
        </div>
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
