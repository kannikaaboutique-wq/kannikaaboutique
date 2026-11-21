// Central place for order / payment / return constants and shipping rules.

const ORDER_STATUS = {
  PLACED: 'PLACED',
  PAYMENT_PENDING: 'PAYMENT_PENDING',
  PAYMENT_VERIFIED: 'PAYMENT_VERIFIED',
  PROCESSING: 'PROCESSING',
  PACKED: 'PACKED',
  DISPATCHED: 'DISPATCHED',
  OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
  RETURN_REQUESTED: 'RETURN_REQUESTED',
  REFUNDED: 'REFUNDED',
};

const ORDER_STATUS_LABELS = {
  PLACED: 'Order Placed',
  PAYMENT_PENDING: 'Payment Verification Pending',
  PAYMENT_VERIFIED: 'Payment Verified',
  PROCESSING: 'Processing',
  PACKED: 'Packed',
  DISPATCHED: 'Dispatched',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  RETURN_REQUESTED: 'Return Requested',
  REFUNDED: 'Refunded',
};

const PAYMENT_STATUS = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
  REFUNDED: 'REFUNDED',
};

const RETURN_TYPES = ['RETURN', 'EXCHANGE'];
const RETURN_STATUS = ['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'];
const RETURN_REASONS = [
  'Size / fit issue',
  'Damaged item',
  'Defective item',
  'Wrong item received',
  'Colour different from website',
  'Quality not as expected',
  'Other',
];
// Reasons where the policy asks for photos as proof
const REASONS_NEEDING_PHOTOS = ['Damaged item', 'Defective item', 'Wrong item received'];
const RETURN_WINDOW_DAYS = 7;

// Shipping: flat charge, free when the subtotal is ABOVE the threshold. Overridable from .env.
const envNumber = (v, fallback, { min = 0 } = {}) => {
  if (v === undefined || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) && n >= min ? n : fallback;
};
const SHIPPING_CHARGE = envNumber(process.env.SHIPPING_CHARGE, 70);
const FREE_SHIPPING_ABOVE = envNumber(process.env.FREE_SHIPPING_ABOVE, 1999, { min: 1 });

const MAX_ADDRESSES = 10;
const MAX_CART_QTY_PER_LINE = 10;

module.exports = {
  ORDER_STATUS, ORDER_STATUS_LABELS, PAYMENT_STATUS,
  RETURN_TYPES, RETURN_STATUS, RETURN_REASONS, REASONS_NEEDING_PHOTOS, RETURN_WINDOW_DAYS,
  SHIPPING_CHARGE, FREE_SHIPPING_ABOVE, MAX_ADDRESSES, MAX_CART_QTY_PER_LINE,
};
