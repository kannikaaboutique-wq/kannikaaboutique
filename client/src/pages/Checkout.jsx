import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader/Loader';
import { AddressFields, EMPTY_ADDRESS, validateAddress } from '../components/AddressForm/AddressForm';
import { OrderSummary } from './Cart';
import { getAddresses } from '../api/addressApi';
import { getQrDetails, placeOrder } from '../api/orderApi';
import { imageUrl } from '../utils/imageUrl';
import { formatPrice } from '../utils/price';
import { addressLine } from '../utils/orderStatus';
import { checkImage, newKey } from '../utils/upload';
import { notifyError, notifySuccess } from '../utils/toast';
import siteConfig from '../config/siteConfig';

export default function Checkout() {
  const { user } = useAuth();
  const { cart, refresh } = useCart();
  const navigate = useNavigate();
  const idempotencyKey = useRef(newKey()); // same key for every retry of THIS checkout => no duplicate orders

  const [ready, setReady] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [qr, setQr] = useState(null);
  const [selected, setSelected] = useState('new'); // saved address id or 'new'
  const [form, setForm] = useState({ ...EMPTY_ADDRESS, fullName: user.name, email: user.email, mobile: user.phone || '' });
  const [saveAddress, setSaveAddress] = useState(true);
  const [reference, setReference] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    Promise.all([refresh(), getAddresses(), getQrDetails()])
      .then(([, addrs, q]) => {
        if (!alive) return;
        setAddresses(addrs);
        setQr(q);
        const def = addrs.find((a) => a.isDefault) || addrs[0];
        if (def) setSelected(def._id);
      })
      .catch((e) => notifyError(e.message))
      .finally(() => alive && setReady(true));
    return () => { alive = false; };
  }, [refresh]);

  useEffect(() => {
    if (!file) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const upiLink = useMemo(() => {
    if (!qr?.upiId) return '';
    const p = new URLSearchParams({ pa: qr.upiId, pn: siteConfig.name, am: String(cart.totalAmount), cu: 'INR', tn: 'Kannikaa Boutique order' });
    return `upi://pay?${p.toString()}`;
  }, [qr, cart.totalAmount]);

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const problem = checkImage(f);
    if (problem) { notifyError(problem); e.target.value = ''; return; }
    setFile(f);
  };

  const copyUpi = () => navigator.clipboard?.writeText(qr.upiId).then(() => notifySuccess('UPI ID copied')).catch(() => {});

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!cart.items.length) return setError('Your cart is empty');
    if (cart.hasIssues) return setError('Some items in your cart are unavailable. Please update your cart.');
    if (selected === 'new') {
      const problem = validateAddress(form);
      if (problem) return setError(problem);
    }
    if (!file) return setError('Please upload the screenshot of your successful payment');
    if (reference && !/^[A-Za-z0-9-]{1,40}$/.test(reference)) return setError('Transaction reference can only contain letters, numbers and hyphens');

    const fd = new FormData();
    fd.append('idempotencyKey', idempotencyKey.current);
    fd.append('expectedTotal', String(cart.totalAmount)); // only a safety check - the server recalculates everything
    if (selected === 'new') {
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v ?? '').trim()));
      fd.append('saveAddress', String(saveAddress));
    } else {
      fd.append('addressId', selected);
    }
    if (reference) fd.append('paymentReference', reference.trim());
    fd.append('paymentScreenshot', file);

    setBusy(true);
    try {
      const { order } = await placeOrder(fd);
      await refresh();
      notifySuccess('Order placed! Your payment is pending verification.');
      navigate(`/account/orders/${order._id}`, { replace: true, state: { justPlaced: true } });
    } catch (err) {
      setError(err.message);
      notifyError(err.message);
      refresh(); // amounts / stock may have changed
    } finally {
      setBusy(false);
    }
  };

  if (!ready) return <Loader fullPage />;

  if (!cart.items.length) {
    return (
      <div className="container page-hero">
        <h1>Checkout</h1>
        <div className="empty-state" style={{ marginTop: 28 }}>Your cart is empty.<br /><br /><Link to="/shop" className="btn btn-primary">Browse products</Link></div>
      </div>
    );
  }

  const qrActive = qr?.enabled;

  return (
    <div className="container">
      <div className="page-hero"><h1>Checkout</h1><p>Delivery details and payment</p></div>
      <form className="cart-grid" onSubmit={submit} noValidate>
        <div className="co-main">
          <section className="card co-card">
            <h3>1. Delivery address</h3>
            {addresses.map((a) => (
              <label key={a._id} className={`addr-opt ${selected === a._id ? 'on' : ''}`}>
                <input type="radio" name="addr" checked={selected === a._id} onChange={() => setSelected(a._id)} />
                <span><b>{a.fullName}</b>{a.label && <em> · {a.label}</em>} · {a.mobile}<br /><small>{addressLine(a)}</small></span>
              </label>
            ))}
            <label className={`addr-opt ${selected === 'new' ? 'on' : ''}`}>
              <input type="radio" name="addr" checked={selected === 'new'} onChange={() => setSelected('new')} />
              <span><b>Use a new address</b></span>
            </label>
            {selected === 'new' && (
              <div className="addr-new">
                <AddressFields value={form} onChange={setForm} />
                <label className="check-inline"><input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} /> Save this address for next time</label>
              </div>
            )}
          </section>

          <section className="card co-card">
            <h3>2. Pay by UPI</h3>
            {!qrActive ? (
              <p className="form-error">UPI payment is not available right now. Please contact us on{' '}
                <a href={`https://wa.me/${siteConfig.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a>.</p>
            ) : (
              <>
                <div className="pay-box">
                  <div className="pay-qr"><img src={imageUrl(qr.qrImage)} alt="UPI QR code" /></div>
                  <div className="pay-info">
                    <p className="pay-label">Amount to pay</p>
                    <p className="pay-amount">{formatPrice(cart.totalAmount)}</p>
                    {qr.upiId && (
                      <p className="pay-upi">UPI ID: <b>{qr.upiId}</b> <button type="button" className="link-btn" onClick={copyUpi}>Copy</button></p>
                    )}
                    {upiLink && <a href={upiLink} className="btn btn-outline btn-sm pay-app">Pay with a UPI app (mobile)</a>}
                  </div>
                </div>
                <div className="pay-steps">
                  <p><b>How to pay</b></p>
                  <ol>
                    <li>Scan the QR code with any UPI app (GPay, PhonePe, Paytm, …).</li>
                    <li>Pay exactly <b>{formatPrice(cart.totalAmount)}</b>.</li>
                    <li>Take a screenshot of the successful payment.</li>
                    <li>Upload it below and place your order.</li>
                  </ol>
                  {qr.instructions && <p className="pay-note">{qr.instructions}</p>}
                </div>

                <div className="field"><label htmlFor="ref">UPI transaction reference / UTR (optional)</label>
                  <input id="ref" value={reference} maxLength={40} onChange={(e) => setReference(e.target.value)} placeholder="e.g. 412345678901" /></div>

                <div className="field"><label htmlFor="shot">Payment screenshot *</label>
                  <input id="shot" type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} />
                  <small>JPG, PNG or WEBP · max 5 MB</small></div>
                {preview && <img className="shot-preview" src={preview} alt="Payment screenshot preview" />}
                <p className="pay-note">Your order is confirmed only after the boutique verifies the payment.</p>
              </>
            )}
          </section>
        </div>

        <OrderSummary cart={cart}>
          <div className="sum-items">
            {cart.items.map((l) => (
              <div key={l.itemId} className="sum-item">
                <img src={imageUrl(l.image)} alt="" />
                <div><b>{l.name}</b><small>{l.size && `Size ${l.size} · `}Qty {l.quantity}</small></div>
                <span>{formatPrice(l.lineTotal)}</span>
              </div>
            ))}
          </div>
          {error && <p className="form-error">{error}</p>}
          <button className="btn btn-primary" disabled={busy || !qrActive}>{busy ? 'Placing order…' : `Place Order · ${formatPrice(cart.totalAmount)}`}</button>
          <Link to="/cart" className="btn btn-outline" style={{ marginTop: 10 }}>Back to cart</Link>
        </OrderSummary>
      </form>
    </div>
  );
}
