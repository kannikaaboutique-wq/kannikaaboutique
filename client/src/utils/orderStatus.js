export const STATUS_LABELS = {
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

// Normal journey of an order (shown as the tracking timeline)
export const FLOW = ['PLACED', 'PAYMENT_PENDING', 'PAYMENT_VERIFIED', 'PROCESSING', 'PACKED', 'DISPATCHED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export const PAYMENT_LABELS = { PENDING: 'Pending verification', VERIFIED: 'Verified', REJECTED: 'Rejected', REFUNDED: 'Refunded' };

// colour class for badges
export const statusTone = (s) =>
  ({
    DELIVERED: 'ok', PAYMENT_VERIFIED: 'ok', VERIFIED: 'ok', APPROVED: 'ok', COMPLETED: 'ok',
    CANCELLED: 'bad', REJECTED: 'bad',
    PAYMENT_PENDING: 'warn', PENDING: 'warn', PLACED: 'warn', RETURN_REQUESTED: 'warn',
    REFUNDED: 'info',
  }[s] || 'info');

export const formatDate = (d, withTime = true) =>
  d ? new Date(d).toLocaleString('en-IN', withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }) : '—';

export const addressLine = (a) =>
  [a.doorNo, a.street, a.area, a.city, a.district, a.state].filter(Boolean).join(', ') + (a.pincode ? ` - ${a.pincode}` : '');
