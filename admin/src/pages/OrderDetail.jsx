import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Layout from '../components/Layout/Layout';
import Loader from '../components/Loader/Loader';
import StatusBadge from '../components/StatusBadge/StatusBadge';
import SecureImage from '../components/SecureImage/SecureImage';
import { approvePayment, getOrder, rejectPayment, updateDispatch, updateOrderStatus } from '../api/adminOrderApi';
import { imageUrl } from '../utils/imageUrl';
import { formatPrice } from '../utils/price';
import { STATUS_LABELS, addressLine, formatDate } from '../utils/orderStatus';
import { notifyError, notifySuccess } from '../utils/toast';
import './Commerce.css';

// Statuses handled by the dispatch endpoint (it also stores courier details)
const FULFILMENT = ['PROCESSING', 'PACKED', 'DISPATCHED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [zoom, setZoom] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [ship, setShip] = useState({ courierPartner: '', trackingNumber: '', trackingUrl: '', dispatchDate: '', estimatedDelivery: '' });

  const apply = (o) => {
    setOrder(o);
    setShip({
      courierPartner: o.dispatch?.courierPartner || '', trackingNumber: o.dispatch?.trackingNumber || '', trackingUrl: o.dispatch?.trackingUrl || '',
      dispatchDate: day(o.dispatch?.dispatchDate), estimatedDelivery: day(o.dispatch?.estimatedDelivery),
    });
    setStatus(''); setNote(''); setRejecting(false); setReason('');
  };

  useEffect(() => { getOrder(id).then(apply).catch((e) => setError(e.message)); }, [id]);

  const run = async (key, fn, okMsg) => {
    setBusy(key);
    try { apply(await fn()); notifySuccess(okMsg); } catch (e) { notifyError(e.message); } finally { setBusy(''); }
  };

  if (error) return <Layout title="Order"><div className="empty">{error}<br /><br /><Link to="/orders" className="btn btn-outline btn-sm">Back to orders</Link></div></Layout>;
  if (!order) return <Layout title="Order"><Loader /></Layout>;

  const canApprove = ['PENDING', 'REJECTED'].includes(order.paymentStatus) && !['CANCELLED', 'REFUNDED'].includes(order.orderStatus) && order.hasPaymentScreenshot;
  const canReject = order.paymentStatus === 'PENDING' && order.orderStatus === 'PAYMENT_PENDING';
  const shipEditable = order.paymentStatus === 'VERIFIED' && ['PAYMENT_VERIFIED', ...FULFILMENT].includes(order.orderStatus);

  const shipBody = () => ({ ...ship });
  const submitStatus = (e) => {
    e.preventDefault();
    if (!status) return notifyError('Choose the new status');
    if (FULFILMENT.includes(status) && ['PAYMENT_VERIFIED', ...FULFILMENT].includes(order.orderStatus)) return run('status', () => updateDispatch(order._id, { ...shipBody(), status, note }), `Status updated to ${STATUS_LABELS[status]}`);
    if (status === 'CANCELLED' && !window.confirm('Cancel this order? Stock will be returned to the shop.')) return undefined;
    return run('status', () => updateOrderStatus(order._id, status, note), `Status updated to ${STATUS_LABELS[status]}`);
  };

  return (
    <Layout title={`Order ${order.orderId}`}>
      <p style={{ marginBottom: 14 }}><Link to="/orders" className="muted">← All orders</Link></p>

      <div className="card od-card od-head">
        <div><h2>{order.orderId}</h2><small>Placed {formatDate(order.createdAt)}</small></div>
        <div className="badges"><StatusBadge status={order.orderStatus} /><StatusBadge status={order.paymentStatus} kind="payment" /></div>
      </div>

      <div className="od-grid">
        <div className="od-col">
          {/* ---------- Payment verification ---------- */}
          <div className="card od-card">
            <h3>Payment verification</h3>
            <dl className="kv">
              <dt>Amount to match</dt><dd><b className="big">{formatPrice(order.totalAmount)}</b></dd>
              <dt>Method</dt><dd>Manual UPI</dd>
              <dt>Customer reference</dt><dd>{order.paymentReference || '—'}</dd>
              <dt>Payment status</dt><dd><StatusBadge status={order.paymentStatus} kind="payment" /></dd>
              {order.paymentRejectionReason && <><dt>Rejection reason</dt><dd className="bad-text">{order.paymentRejectionReason}</dd></>}
            </dl>
            {order.hasPaymentScreenshot ? (
              <div className="shot-box">
                <SecureImage className="shot" endpoint={`/admin/orders/${order._id}/payment-screenshot`} alt="Payment screenshot" onClick={() => setZoom(true)} />
                <small>Click the image to enlarge. Compare the amount, date and UPI ID with the details above.</small>
              </div>
            ) : <p className="muted">No screenshot uploaded.</p>}

            {(canApprove || canReject) && !rejecting && (
              <div className="form-actions">
                {canApprove && <button className="btn btn-primary btn-sm" disabled={busy === 'pay'} onClick={() => window.confirm(`Confirm that you received ${formatPrice(order.totalAmount)} for this order?`) && run('pay', () => approvePayment(order._id), 'Payment verified')}>{busy === 'pay' ? '…' : '✓ Approve payment'}</button>}
                {canReject && <button className="btn btn-danger btn-sm" onClick={() => setRejecting(true)}>✕ Reject payment</button>}
              </div>
            )}
            {rejecting && (
              <div className="reject-box">
                <label htmlFor="rej">Reason (shown to the customer) *</label>
                <textarea id="rej" rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Amount does not match / screenshot unclear" />
                <div className="form-actions">
                  <button className="btn btn-danger btn-sm" disabled={busy === 'rej' || reason.trim().length < 3} onClick={() => run('rej', () => rejectPayment(order._id, reason.trim()), 'Payment rejected')}>{busy === 'rej' ? '…' : 'Confirm rejection'}</button>
                  <button className="btn btn-outline btn-sm" onClick={() => setRejecting(false)}>Cancel</button>
                </div>
              </div>
            )}
          </div>

          {/* ---------- Status ---------- */}
          <div className="card od-card">
            <h3>Update order status</h3>
            {order.nextStatuses?.length ? (
              <form onSubmit={submitStatus}>
                <div className="field"><label htmlFor="st">New status</label>
                  <select id="st" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="">Select…</option>
                    {order.nextStatuses.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                  </select></div>
                <div className="field"><label htmlFor="nt">Note (visible to the customer, optional)</label>
                  <input id="nt" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></div>
                {order.paymentStatus !== 'VERIFIED' && order.orderStatus === 'PAYMENT_PENDING' && <p className="muted">Processing and dispatch unlock after the payment is approved.</p>}
                <button className="btn btn-primary btn-sm" disabled={busy === 'status' || !status}>{busy === 'status' ? 'Updating…' : 'Update status'}</button>
              </form>
            ) : <p className="muted">No further status changes are possible.</p>}
          </div>

          {/* ---------- Dispatch ---------- */}
          <div className="card od-card">
            <h3>Dispatch management</h3>
            {!shipEditable && <p className="muted">Available once the payment is verified and the order is active.</p>}
            <fieldset disabled={!shipEditable} className="plain">
              <div className="row-2">
                <div className="field"><label>Courier partner</label><input value={ship.courierPartner} maxLength={80} onChange={(e) => setShip({ ...ship, courierPartner: e.target.value })} placeholder="e.g. DTDC, India Post" /></div>
                <div className="field"><label>Tracking number</label><input value={ship.trackingNumber} maxLength={80} onChange={(e) => setShip({ ...ship, trackingNumber: e.target.value })} /></div>
              </div>
              <div className="field"><label>Tracking URL</label><input type="url" value={ship.trackingUrl} maxLength={500} onChange={(e) => setShip({ ...ship, trackingUrl: e.target.value })} placeholder="https://…" /></div>
              <div className="row-2">
                <div className="field"><label>Dispatch date</label><input type="date" value={ship.dispatchDate} onChange={(e) => setShip({ ...ship, dispatchDate: e.target.value })} /></div>
                <div className="field"><label>Estimated delivery</label><input type="date" value={ship.estimatedDelivery} onChange={(e) => setShip({ ...ship, estimatedDelivery: e.target.value })} /></div>
              </div>
              <button type="button" className="btn btn-primary btn-sm" disabled={busy === 'ship'} onClick={() => run('ship', () => updateDispatch(order._id, shipBody()), 'Shipping details saved')}>{busy === 'ship' ? 'Saving…' : 'Save shipping details'}</button>
            </fieldset>
          </div>
        </div>

        <div className="od-col">
          <div className="card od-card">
            <h3>Customer</h3>
            <p><b>{order.customer.name}</b></p>
            <p className="muted">{order.customer.mobile} · {order.customer.email}</p>
            <p>{addressLine(order.shippingAddress)}</p>
            {order.shippingAddress.landmark && <p className="muted">Landmark: {order.shippingAddress.landmark}</p>}
            {order.shippingAddress.deliveryInstructions && <p className="muted">Instructions: {order.shippingAddress.deliveryInstructions}</p>}
          </div>

          <div className="card od-card">
            <h3>Items</h3>
            {order.items.map((i) => (
              <div className="od-item" key={i._id}>
                <img src={imageUrl(i.image)} alt="" />
                <div><b>{i.name}</b><small>{i.size && `Size ${i.size} · `}{i.color && `${i.color} · `}{formatPrice(i.unitPrice)} × {i.quantity}</small></div>
                <b>{formatPrice(i.lineTotal)}</b>
              </div>
            ))}
            <div className="sum-row"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
            <div className="sum-row"><span>Shipping</span><span>{order.shippingCharge ? formatPrice(order.shippingCharge) : 'FREE'}</span></div>
            <div className="sum-row total"><span>Total</span><span>{formatPrice(order.totalAmount)}</span></div>
          </div>

          <div className="card od-card">
            <h3>Status history</h3>
            <ul className="log">
              {[...order.statusHistory].reverse().map((h, i) => (
                <li key={i}><b>{STATUS_LABELS[h.status]}</b><small>{formatDate(h.at)} · {h.changedByRole}</small>{h.note && <em>{h.note}</em>}</li>
              ))}
            </ul>
          </div>

          <div className="card od-card">
            <h3>Payment audit history</h3>
            <ul className="log">
              {[...(order.paymentHistory || [])].reverse().map((h, i) => (
                <li key={i}><b>{h.action}</b><small>{formatDate(h.at)}{h.byName && ` · ${h.byName}`}</small>{h.reason && <em>{h.reason}</em>}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {zoom && (
        <div className="lightbox" onClick={() => setZoom(false)} role="dialog" aria-label="Payment screenshot">
          <SecureImage endpoint={`/admin/orders/${order._id}/payment-screenshot`} alt="Payment screenshot" />
          <button className="btn btn-outline btn-sm" onClick={() => setZoom(false)}>Close</button>
        </div>
      )}
    </Layout>
  );
}
