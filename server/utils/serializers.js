const { nextAdminStatuses } = require('./orderStatus');

const base = (order) => {
  const o = typeof order.toObject === 'function' ? order.toObject() : { ...order };
  o.hasPaymentScreenshot = Boolean(o.paymentScreenshot);
  delete o.paymentScreenshot; // the private file name is never exposed; images are fetched via protected endpoints
  delete o.idempotencyKey;
  delete o.__v;
  return o;
};

// Full detail for admins (includes the payment audit trail).
const adminOrder = (order) => {
  const o = base(order);
  o.nextStatuses = nextAdminStatuses(o.orderStatus);
  return o;
};

// What the customer may see: no audit trail, no admin identities.
const userOrder = (order) => {
  const o = base(order);
  delete o.paymentHistory;
  delete o.stockRestored;
  o.statusHistory = (o.statusHistory || []).map(({ status, note, at }) => ({ status, note, at }));
  return o;
};

const returnRequest = (r, { admin = false } = {}) => {
  const o = typeof r.toObject === 'function' ? r.toObject() : { ...r };
  o.imageCount = (o.images || []).length;
  o.imageFiles = o.images || []; // Cloudinary URLs, only fetched through the protected image endpoint
  delete o.images;
  delete o.__v;
  if (!admin) o.history = (o.history || []).map(({ status, note, at }) => ({ status, note, at }));
  return o;
};

module.exports = { adminOrder, userOrder, returnRequest };
