import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../../components/Loader/Loader';
import StatusBadge from '../../components/StatusBadge/StatusBadge';
import { getMyOrders } from '../../api/orderApi';
import { imageUrl } from '../../utils/imageUrl';
import { formatPrice } from '../../utils/price';
import { addressLine, formatDate } from '../../utils/orderStatus';
import { notifyError } from '../../utils/toast';

export default function Orders() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setData(null);
    getMyOrders({ page, limit: 10 }).then(setData).catch((e) => { notifyError(e.message); setData({ orders: [], pages: 0 }); });
  }, [page]);

  if (!data) return <Loader />;
  if (!data.orders.length) return <div className="empty-state">You have not placed any orders yet.<br /><br /><Link to="/shop" className="btn btn-primary">Start shopping</Link></div>;

  return (
    <>
      {data.orders.map((o) => (
        <div className="card order-card" key={o._id}>
          <div className="oc-head">
            <div><b>{o.orderId}</b><small>Placed on {formatDate(o.createdAt)}</small></div>
            <div className="oc-badges"><StatusBadge status={o.orderStatus} /><StatusBadge status={o.paymentStatus} kind="payment" /></div>
          </div>
          <div className="oc-items">
            {o.items.map((i) => (
              <div className="oc-item" key={i._id}>
                <img src={imageUrl(i.image)} alt={i.name} />
                <div><b>{i.name}</b><small>{i.size && `Size ${i.size} · `}Qty {i.quantity} · {formatPrice(i.unitPrice)}</small></div>
              </div>
            ))}
          </div>
          <p className="oc-addr muted">Deliver to: {o.customer.name}, {addressLine(o.shippingAddress)}</p>
          <div className="oc-foot"><strong>Total {formatPrice(o.totalAmount)}</strong><Link to={`/account/orders/${o._id}`} className="btn btn-primary btn-sm">View Details</Link></div>
        </div>
      ))}
      {data.pages > 1 && (
        <div className="pager">
          <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
          <span>Page {page} of {data.pages}</span>
          <button className="btn btn-outline btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}
    </>
  );
}
