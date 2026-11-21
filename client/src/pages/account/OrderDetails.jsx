import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Loader from '../../components/Loader/Loader';
import StatusBadge from '../../components/StatusBadge/StatusBadge';
import OrderTimeline from '../../components/OrderTimeline/OrderTimeline';
import SecureImage from '../../components/SecureImage/SecureImage';
import { getMyOrder, resubmitPaymentProof } from '../../api/orderApi';
import { imageUrl } from '../../utils/imageUrl';
import { formatPrice } from '../../utils/price';
import { addressLine, formatDate } from '../../utils/orderStatus';
import { checkImage } from '../../utils/upload';
import { notifyError, notifySuccess } from '../../utils/toast';

export default function OrderDetails() {
  const { id } = useParams();
  const { state } = useLocation();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setOrder(null); setError('');
    getMyOrder(id).then((d) => setOrder(d.order)).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="empty-state">{error}<br /><br /><Link to="/account/orders" className="btn btn-outline btn-sm">Back to orders</Link></div>;
  if (!order) return <Loader />;

  const d = order.dispatch || {};
  const hasDispatch = d.courierPartner || d.trackingNumber || d.estimatedDelivery;
  const canReupload = order.paymentStatus === 'REJECTED' && order.orderStatus === 'PAYMENT_PENDING';
  const canReturn = order.orderStatus === 'DELIVERED';

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const p = checkImage(f);
    if (p) { notifyError(p); e.target.value = ''; return; }
    setFile(f);
  };

  const reupload = async (e) => {
    e.preventDefault();
    if (!file) return notifyError('Choose the new payment screenshot');
    const fd = new FormData();
    fd.append('paymentScreenshot', file);
    setBusy(true);
    try {
      const r = await resubmitPaymentProof(order._id, fd);
      setOrder(r.order); setFile(null);
      notifySuccess('Screenshot uploaded. We will verify it shortly.');
    } catch (err) { notifyError(err.message); } finally { setBusy(false); }
  };

  return (
    <>
      <p><Link to="/account/orders" className="muted">← All orders</Link></p>
      {(state?.justPlaced || order.paymentStatus === 'PENDING') && order.orderStatus === 'PAYMENT_PENDING' && (
        <div className="notice notice-warn"><b>Payment pending verification.</b> {state?.justPlaced && 'Thank you for your order! '}The boutique will check your payment screenshot and confirm your order. You can follow the progress below.</div>
      )}
      {canReupload && (
        <form className="notice notice-bad" onSubmit={reupload}>
          <p><b>Your payment was rejected.</b> Reason: {order.paymentRejectionReason}</p>
          <p>Please upload a clear screenshot of the successful payment.</p>
          <div className="reup"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} /><button className="btn btn-primary btn-sm" disabled={busy || !file}>{busy ? 'Uploading…' : 'Upload new screenshot'}</button></div>
        </form>
      )}

      <div className="card acc-card">
        <div className="oc-head">
          <div><h3 style={{ marginBottom: 2 }}>{order.orderId}</h3><small>Placed on {formatDate(order.createdAt)}</small></div>
          <div className="oc-badges"><StatusBadge status={order.orderStatus} /><StatusBadge status={order.paymentStatus} kind="payment" /></div>
        </div>
      </div>

      <div className="card acc-card"><h3>Order tracking</h3><OrderTimeline order={order} /></div>

      {hasDispatch && (
        <div className="card acc-card">
          <h3>Shipping details</h3>
          <dl className="kv">
            {d.courierPartner && <><dt>Courier partner</dt><dd>{d.courierPartner}</dd></>}
            {d.trackingNumber && <><dt>Tracking number</dt><dd>{d.trackingNumber}</dd></>}
            {d.dispatchDate && <><dt>Dispatch date</dt><dd>{formatDate(d.dispatchDate, false)}</dd></>}
            {d.estimatedDelivery && <><dt>Estimated delivery</dt><dd>{formatDate(d.estimatedDelivery, false)}</dd></>}
          </dl>
          {d.trackingUrl && <a className="btn btn-outline btn-sm" href={d.trackingUrl} target="_blank" rel="noreferrer noopener">Track shipment</a>}
        </div>
      )}

      <div className="card acc-card">
        <h3>Items</h3>
        {order.items.map((i) => (
          <div className="oc-item row" key={i._id}>
            <img src={imageUrl(i.image)} alt={i.name} />
            <div><b>{i.name}</b><small>{i.size && `Size ${i.size} · `}{i.color && `${i.color} · `}Qty {i.quantity} × {formatPrice(i.unitPrice)}</small></div>
            <strong>{formatPrice(i.lineTotal)}</strong>
          </div>
        ))}
        <div className="sum-row"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
        <div className="sum-row"><span>Shipping</span><span>{order.shippingCharge === 0 ? 'FREE' : formatPrice(order.shippingCharge)}</span></div>
        <div className="sum-row total"><span>Total</span><span>{formatPrice(order.totalAmount)}</span></div>
      </div>

      <div className="acc-two">
        <div className="card acc-card">
          <h3>Delivery address</h3>
          <p><b>{order.customer.name}</b></p>
          <p className="muted">{order.customer.mobile} · {order.customer.email}</p>
          <p>{addressLine(order.shippingAddress)}</p>
          {order.shippingAddress.landmark && <p className="muted">Landmark: {order.shippingAddress.landmark}</p>}
          {order.shippingAddress.deliveryInstructions && <p className="muted">Instructions: {order.shippingAddress.deliveryInstructions}</p>}
        </div>
        <div className="card acc-card">
          <h3>Payment</h3>
          <p>Method: Manual UPI</p>
          <p>Status: <StatusBadge status={order.paymentStatus} kind="payment" /></p>
          {order.paymentReference && <p className="muted">Reference: {order.paymentReference}</p>}
          {order.paymentStatus === 'REJECTED' && order.paymentRejectionReason && <p className="form-error">Rejected: {order.paymentRejectionReason}</p>}
          {order.hasPaymentScreenshot && <SecureImage className="shot-thumb" endpoint={`/orders/${order._id}/payment-screenshot`} alt="Your payment screenshot" />}
        </div>
      </div>

      {canReturn && <p><Link to={`/account/returns?order=${order._id}`} className="btn btn-outline">Request return / exchange</Link></p>}
    </>
  );
}
