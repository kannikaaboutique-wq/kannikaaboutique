const crypto = require('crypto');
const Product = require('../models/Product');
const HttpError = require('../utils/httpError');
const { ORDER_STATUS: S, ORDER_STATUS_LABELS, PAYMENT_STATUS } = require('../config/constants');
const { canAdminTransition, NEEDS_VERIFIED_PAYMENT } = require('../utils/orderStatus');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no look-alike characters

// e.g. KB-260915-7QX4M
const generateOrderId = () => {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const bytes = crypto.randomBytes(5);
  const rand = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
  return `KB-${ymd}-${rand}`;
};

// Atomically takes stock for every tracked product. Throws 409 (and gives everything back) if any line can't be served.
const reserveStock = async (lines) => {
  const taken = [];
  try {
    for (const l of lines) {
      if (l.product.stock == null) continue; // quantity not tracked for this product
      const r = await Product.updateOne(
        { _id: l.product._id, inStock: true, stock: { $gte: l.quantity } },
        { $inc: { stock: -l.quantity } }
      );
      if (r.modifiedCount !== 1) throw new HttpError(409, `Sorry, "${l.name}" does not have enough stock right now`);
      taken.push(l);
    }
  } catch (err) {
    await releaseStock(taken.map((l) => ({ product: l.product._id, quantity: l.quantity })));
    throw err;
  }
};

const releaseStock = async (items) => {
  for (const i of items) {
    await Product.updateOne({ _id: i.product, stock: { $ne: null } }, { $inc: { stock: i.quantity } });
  }
};

const pushStatus = (order, status, { by = null, role = 'system', note = '' } = {}) => {
  order.orderStatus = status;
  order.statusHistory.push({ status, note, changedBy: by, changedByRole: role, at: new Date() });
};

// The one place where an order's status is changed by an admin. Validates the move, applies side effects.
// Caller must save() the order afterwards.
const changeStatus = async (order, to, { admin, note = '' } = {}) => {
  const from = order.orderStatus;
  if (from === to) throw new HttpError(400, `Order is already "${ORDER_STATUS_LABELS[to]}"`);
  if (!canAdminTransition(from, to)) {
    throw new HttpError(400, `An order that is "${ORDER_STATUS_LABELS[from]}" cannot be changed to "${ORDER_STATUS_LABELS[to]}"`);
  }
  if (NEEDS_VERIFIED_PAYMENT.includes(to) && order.paymentStatus !== PAYMENT_STATUS.VERIFIED) {
    throw new HttpError(400, 'Verify the payment before processing or dispatching this order');
  }
  if (to === S.REFUNDED && from === S.CANCELLED && order.paymentStatus !== PAYMENT_STATUS.VERIFIED) {
    throw new HttpError(400, 'There is no verified payment to refund for this order');
  }
  if (to === S.DISPATCHED && (!order.dispatch.courierPartner || !order.dispatch.trackingNumber)) {
    throw new HttpError(400, 'Enter the courier partner and tracking number before marking as dispatched');
  }

  if (to === S.DELIVERED) order.deliveredAt = new Date();
  if (to === S.CANCELLED && !order.stockRestored) {
    await releaseStock(order.items);
    order.stockRestored = true;
  }
  if (to === S.REFUNDED) {
    order.paymentStatus = PAYMENT_STATUS.REFUNDED;
    order.paymentHistory.push({ action: 'REFUNDED', by: admin?._id || null, byName: admin?.name || '', reason: note, at: new Date() });
  }
  pushStatus(order, to, { by: admin?._id || null, role: 'admin', note });
  return order;
};

module.exports = { generateOrderId, reserveStock, releaseStock, pushStatus, changeStatus };
