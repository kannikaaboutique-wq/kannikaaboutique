import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../../components/Loader/Loader';
import StatusBadge from '../../components/StatusBadge/StatusBadge';
import { getMyPayments } from '../../api/orderApi';
import { formatPrice } from '../../utils/price';
import { formatDate } from '../../utils/orderStatus';
import { notifyError } from '../../utils/toast';

export default function Payments() {
  const [list, setList] = useState(null);
  useEffect(() => { getMyPayments().then((d) => setList(d.payments)).catch((e) => { notifyError(e.message); setList([]); }); }, []);

  if (!list) return <Loader />;
  if (!list.length) return <div className="empty-state">No payments yet.</div>;

  return (
    <div className="card acc-card">
      <h3>Payment Details</h3>
      <p className="muted" style={{ marginBottom: 14 }}>Payments are made by UPI and checked manually by the boutique.</p>
      <div className="table-scroll">
        <table className="tbl">
          <thead><tr><th>Order</th><th>Date</th><th>Amount</th><th>Method</th><th>Status</th><th /></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p._id}>
                <td data-l="Order"><b>{p.orderId}</b>{p.reference && <small>Ref: {p.reference}</small>}</td>
                <td data-l="Date">{formatDate(p.createdAt, false)}</td>
                <td data-l="Amount">{formatPrice(p.amount)}</td>
                <td data-l="Method">Manual UPI</td>
                <td data-l="Status"><StatusBadge status={p.status} kind="payment" />{p.status === 'REJECTED' && p.rejectionReason && <small className="bad-text">{p.rejectionReason}</small>}</td>
                <td><Link to={`/account/orders/${p._id}`} className="btn btn-outline btn-sm">View</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
