const HttpError = require('./httpError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_RE = /^[6-9][0-9]{9}$/;
const PINCODE_RE = /^[1-9][0-9]{5}$/;

const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);

// "+91 98765-43210" -> "9876543210"
const normalizeMobile = (v) => {
  const digits = String(v ?? '').replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
};

const requireField = (value, label) => {
  if (!value) throw new HttpError(400, `${label} is required`);
  return value;
};

// Validates + cleans delivery details (used for saved addresses and checkout).
const cleanAddress = (body = {}) => {
  const a = {
    fullName: requireField(str(body.fullName, 80), 'Full name'),
    mobile: normalizeMobile(body.mobile),
    email: str(body.email, 120).toLowerCase(),
    doorNo: requireField(str(body.doorNo, 60), 'Door / flat number'),
    street: requireField(str(body.street, 120), 'Street name'),
    area: requireField(str(body.area, 120), 'Area'),
    city: requireField(str(body.city, 80), 'City'),
    district: requireField(str(body.district, 80), 'District'),
    state: requireField(str(body.state, 80), 'State'),
    pincode: str(body.pincode, 6),
    landmark: str(body.landmark, 120),
    deliveryInstructions: str(body.deliveryInstructions, 300),
  };
  if (!MOBILE_RE.test(a.mobile)) throw new HttpError(400, 'Enter a valid 10-digit mobile number');
  if (!EMAIL_RE.test(a.email)) throw new HttpError(400, 'Enter a valid email address');
  if (!PINCODE_RE.test(a.pincode)) throw new HttpError(400, 'Enter a valid 6-digit pincode');
  return a;
};

// Only absolute http(s) URLs or site-relative paths ("/shop") - blocks javascript: etc.
const isSafeUrl = (v) => /^https?:\/\/[^\s]+$/i.test(v) || /^\/(?!\/)[^\s]*$/.test(v);

module.exports = { EMAIL_RE, MOBILE_RE, PINCODE_RE, str, normalizeMobile, cleanAddress, isSafeUrl };
