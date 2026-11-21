import { useState } from 'react';

export const EMPTY_ADDRESS = {
  label: '', fullName: '', mobile: '', email: '', doorNo: '', street: '', area: '', city: '', district: '', state: 'Tamil Nadu',
  pincode: '', landmark: '', deliveryInstructions: '',
};

const MOBILE_RE = /^[6-9][0-9]{9}$/;
const PIN_RE = /^[1-9][0-9]{5}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REQUIRED = [['fullName', 'Full name'], ['mobile', 'Mobile number'], ['email', 'Email'], ['doorNo', 'Door / flat number'], ['street', 'Street name'], ['area', 'Area'], ['city', 'City'], ['district', 'District'], ['state', 'State'], ['pincode', 'Pincode']];

// Returns the first problem found (or '') so every page validates the same way.
export const validateAddress = (a) => {
  for (const [k, label] of REQUIRED) if (!String(a[k] || '').trim()) return `${label} is required`;
  if (!MOBILE_RE.test(String(a.mobile).replace(/\D/g, '').replace(/^91(?=\d{10}$)/, ''))) return 'Enter a valid 10-digit mobile number';
  if (!EMAIL_RE.test(a.email.trim())) return 'Enter a valid email address';
  if (!PIN_RE.test(a.pincode.trim())) return 'Enter a valid 6-digit pincode';
  return '';
};

// Controlled field group. `value` / `onChange(next)` are owned by the parent.
export function AddressFields({ value, onChange, withLabel = false }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  const f = (k, label, props = {}) => (
    <div className="field"><label htmlFor={`ad-${k}`}>{label}</label>
      <input id={`ad-${k}`} value={value[k] || ''} onChange={set(k)} {...props} /></div>
  );
  return (
    <>
      {withLabel && f('label', 'Label (optional)', { placeholder: 'Home, Office…', maxLength: 30 })}
      <div className="row-2">
        {f('fullName', 'Full name *', { autoComplete: 'name', maxLength: 80 })}
        {f('mobile', 'Mobile number *', { type: 'tel', inputMode: 'numeric', autoComplete: 'tel', maxLength: 14, placeholder: '10-digit number' })}
      </div>
      {f('email', 'Email *', { type: 'email', autoComplete: 'email' })}
      <div className="row-2">
        {f('doorNo', 'Door / flat number *', { maxLength: 60 })}
        {f('street', 'Street name *', { maxLength: 120 })}
      </div>
      <div className="row-2">
        {f('area', 'Area *', { maxLength: 120 })}
        {f('city', 'City *', { maxLength: 80 })}
      </div>
      <div className="row-2">
        {f('district', 'District *', { maxLength: 80 })}
        {f('state', 'State *', { maxLength: 80 })}
      </div>
      <div className="row-2">
        {f('pincode', 'Pincode *', { inputMode: 'numeric', maxLength: 6 })}
        {f('landmark', 'Landmark (optional)', { maxLength: 120 })}
      </div>
      <div className="field"><label htmlFor="ad-instr">Delivery instructions (optional)</label>
        <textarea id="ad-instr" rows={2} maxLength={300} value={value.deliveryInstructions || ''} onChange={set('deliveryInstructions')} style={{ minHeight: 60 }} /></div>
    </>
  );
}

// Stand-alone form used by the My Addresses page.
export default function AddressForm({ initial, onSubmit, onCancel, busy, submitLabel = 'Save address' }) {
  const [value, setValue] = useState({ ...EMPTY_ADDRESS, ...initial });
  const [isDefault, setIsDefault] = useState(Boolean(initial?.isDefault));
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const problem = validateAddress(value);
    if (problem) return setError(problem);
    setError('');
    onSubmit({ ...value, isDefault });
  };

  return (
    <form className="addr-form" onSubmit={submit} noValidate>
      <AddressFields value={value} onChange={setValue} withLabel />
      <label className="check-inline"><input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} /> Make this my default address</label>
      {error && <p className="form-error">{error}</p>}
      <div className="form-actions">
        <button className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
        {onCancel && <button type="button" className="btn btn-outline btn-sm" onClick={onCancel} disabled={busy}>Cancel</button>}
      </div>
    </form>
  );
}
