import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout/Layout';
import Loader from '../components/Loader/Loader';
import StatusBadge from '../components/StatusBadge/StatusBadge';
import { getOrders } from '../api/adminOrderApi';
import { STATUS_LABELS, PAYMENT_LABELS, formatDate } from '../utils/orderStatus';
import { formatPrice } from '../utils/price';
import { notifyError } from '../utils/toast';
import './Commerce.css';

export default function Orders() {
  const [filters, setFilters] = useState({ search: '', date: '', paymentStatus: '', orderStatus: '' });
  const [query, setQuery] = useState(filters);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);

  // debounce typing in the search box; selects/date apply immediately
  useEffect(() => {
    const t = setTimeout(() => { setQuery(filters); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [filters]);

  useEffect(() => {
    let alive = true;
    setData(null);
    const params = { page, limit: 15 };
    Object.entries(query).forEach(([k, v]) => v && (params[k] = v.trim ? v.trim() : v));
    getOrders(params)
      .then((d) => alive && setData(d))
      .catch((e) => { notifyError(e.message); alive && setData({ orders: [], total: 0, pages: 0 }); });
    return () => { alive = false; };
  }, [query, page]);

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  return (
    <Layout title="Orders">
      <div className="page-head"><h2>All Orders {data && `(${data.total})`}</h2></div>
      <div className="toolbar">
        <input type="search" placeholder="Order ID, customer or mobile…" value={filters.search} onChange={set('search')} />
        <input type="date" value={filters.date} onChange={set('date')} aria-label="Order date" />
        <select value={filters.paymentStatus} onChange={set('paymentStatus')}>
          <option value="">All payments</option>
          {Object.entries(PAYMENT_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select value={filters.orderStatus} onChange={set('orderStatus')}>
          <option value="">All order statuses</option>
          {Object.entries(STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        {(filters.search || filters.date || filters.paymentStatus || filters.orderStatus) && (
          <button className="btn btn-outline btn-sm" onClick={() => setFilters({ search: '', date: '', paymentStatus: '', orderStatus: '' })}>Clear</button>
        )}
      </div>

      {!data ? <Loader /> : !data.orders.length ? <div className="empty">No orders found.</div> : (
        <div className="card table-card">
          <div className="table-scroll">
            <table className="tbl">
              <thead><tr><th>Order</th><th>Customer</th><th>Products</th><th>Amount</th><th>Payment</th><th>Order status</th><th /></tr></thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o._id}>
                    <td><b>{o.orderId}</b><small>{formatDate(o.createdAt)}</small></td>
                    <td>{o.customer.name}<small>{o.customer.mobile}</small></td>
                    <td className="prod-cell">{o.items.map((i) => `${i.name}${i.size ? ` (${i.size})` : ''} ×${i.quantity}`).join(', ')}</td>
                    <td><b>{formatPrice(o.totalAmount)}</b><small>Manual UPI</small></td>
                    <td><StatusBadge status={o.paymentStatus} kind="payment" /></td>
                    <td><StatusBadge status={o.orderStatus} /></td>
                    <td><Link to={`/orders/${o._id}`} className="btn btn-outline btn-sm">Open</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
