const mongoose = require('mongoose');
const Order = require('../models/Order');
const Address = require('../models/Address');
const PaymentSettings = require('../models/PaymentSettings');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { removePrivate, sendPrivate } = require('../utils/files');
const { cleanAddress, str } = require('../utils/validators');
const { userOrder } = require('../utils/serializers');
const { loadCart } = require('../services/cartService');
const { generateOrderId, reserveStock, releaseStock, pushStatus } = require('../services/orderService');
const { ORDER_STATUS: S, PAYMENT_STATUS, MAX_ADDRESSES } = require('../config/constants');

const KEY_RE = /^[A-Za-z0-9_-]{8,80}$/;
const REF_RE = /^[A-Za-z0-9-]{0,40}$/;
const isTrue = (v) => v === true || v === 'true' || v === '1' || v === 'on';
const filenameOf = (file) => (file ? file.filename : '');

const findOwnOrder = async (req) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Order not found');
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new HttpError(404, 'Order not found'); // 404 (not 403) so ids of other people's orders can't be probed
  return order;
};

// POST /api/orders  (multipart: paymentScreenshot + checkout fields)
// The order is built ONLY from the server-side cart; prices, shipping and total are calculated here.
const createOrder = asyncHandler(async (req, res) => {
  const file = req.file;
  let stockLines = null;
  let released = false;
  try {
    if (!file) throw new HttpError(400, 'Please upload your payment screenshot');

    const settings = await PaymentSettings.getSingleton();
    if (!settings.enabled) throw new HttpError(400, 'Manual UPI payment is currently unavailable. Please contact the boutique.');

    const idempotencyKey = String(req.body.idempotencyKey || '');
    if (!KEY_RE.test(idempotencyKey)) throw new HttpError(400, 'Invalid checkout session. Please refresh the page and try again.');
    const duplicate = await Order.findOne({ user: req.user._id, idempotencyKey });
    if (duplicate) {
      removePrivate('payments', filenameOf(file));
      return res.status(200).json({ order: userOrder(duplicate), duplicate: true });
    }

    const paymentReference = str(req.body.paymentReference, 40);
    if (!REF_RE.test(paymentReference)) throw new HttpError(400, 'Transaction reference can only contain letters, numbers and hyphens');

    // Delivery details: a saved address (must belong to this user) or the details typed at checkout.
    let details;
    const addressId = req.body.addressId;
    if (addressId) {
      if (!mongoose.isValidObjectId(addressId)) throw new HttpError(400, 'Invalid address');
      const saved = await Address.findOne({ _id: addressId, user: req.user._id });
      if (!saved) throw new HttpError(404, 'Saved address not found');
      details = saved.toObject();
    } else {
      details = cleanAddress(req.body);
    }

    const cart = await loadCart(req.user._id);
    if (!cart.lines.length) throw new HttpError(400, 'Your cart is empty');
    const broken = cart.lines.find((l) => l.issue);
    if (broken) throw new HttpError(409, `${broken.name}: ${broken.issue}. Please update your cart.`);

    const expected = req.body.expectedTotal === undefined || req.body.expectedTotal === '' ? null : Number(req.body.expectedTotal);
    if (expected !== null && expected !== cart.totalAmount) {
      throw new HttpError(409, `The payable amount changed to ₹${cart.totalAmount}. Please review your order and pay the new amount.`);
    }

    await reserveStock(cart.lines);
    stockLines = cart.lines;

    let order;
    try {
      order = await Order.create({
        orderId: generateOrderId(),
        user: req.user._id,
        customer: { name: details.fullName, mobile: details.mobile, email: details.email },
        shippingAddress: {
          doorNo: details.doorNo, street: details.street, area: details.area, city: details.city,
          district: details.district, state: details.state, pincode: details.pincode,
          landmark: details.landmark || '', deliveryInstructions: details.deliveryInstructions || '',
        },
        items: cart.lines.map((l) => ({
          product: l.product._id, name: l.product.name, image: l.product.images[0] || '', size: l.size, color: l.color,
          unitPrice: l.unitPrice, quantity: l.quantity, lineTotal: l.lineTotal,
        })),
        subtotal: cart.subtotal,
        shippingCharge: cart.shippingCharge,
        totalAmount: cart.totalAmount,
        paymentMethod: 'MANUAL_UPI',
        paymentScreenshot: filenameOf(file),
        paymentReference,
        paymentStatus: PAYMENT_STATUS.PENDING,
        paymentHistory: [{ action: 'SUBMITTED', by: req.user._id, byName: req.user.name, at: new Date() }],
        statusHistory: [
          { status: S.PLACED, changedBy: req.user._id, changedByRole: 'user' },
          { status: S.PAYMENT_PENDING, note: 'Waiting for the boutique to verify your payment', changedByRole: 'system' },
        ],
        orderStatus: S.PAYMENT_PENDING,
        idempotencyKey,
      });
    } catch (err) {
      // Two identical requests raced: give the stock back and return the order that won.
      if (err.code === 11000 && err.keyPattern?.idempotencyKey !== undefined) {
        await releaseStock(stockLines.map((l) => ({ product: l.product._id, quantity: l.quantity })));
        released = true;
        removePrivate('payments', filenameOf(file));
        const winner = await Order.findOne({ user: req.user._id, idempotencyKey });
        if (winner) return res.status(200).json({ order: userOrder(winner), duplicate: true });
      }
      throw err;
    }

    await cart.cart.updateOne({ $set: { items: [] } });

    // Optionally remember the address for next time (never blocks the order).
    if (!addressId && isTrue(req.body.saveAddress)) {
      try {
        const count = await Address.countDocuments({ user: req.user._id });
        if (count < MAX_ADDRESSES) {
          await Address.create({ ...details, user: req.user._id, label: str(req.body.addressLabel, 30), isDefault: count === 0 });
        }
      } catch { /* ignore */ }
    }

    res.status(201).json({ order: userOrder(order) });
  } catch (err) {
    if (stockLines && !released) {
      // Anything that failed AFTER stock was taken but before the order existed must hand the stock back.
      const exists = await Order.exists({ user: req.user._id, idempotencyKey: req.body.idempotencyKey });
      if (!exists) await releaseStock(stockLines.map((l) => ({ product: l.product._id, quantity: l.quantity })));
    }
    if (file) removePrivate('payments', filenameOf(file));
    throw err;
  }
});

// GET /api/orders  (only the logged-in user's orders)
const getMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const [orders, total] = await Promise.all([
    Order.find({ user: req.user._id }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Order.countDocuments({ user: req.user._id }),
  ]);
  res.json({ orders: orders.map(userOrder), total, page, pages: Math.ceil(total / limit) });
});

// GET /api/orders/:id
const getMyOrder = asyncHandler(async (req, res) => res.json({ order: userOrder(await findOwnOrder(req)) }));

// GET /api/orders/:id/payment-screenshot  (owner or admin only)
const getPaymentScreenshot = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Order not found');
  const order = await Order.findById(req.params.id).select('user paymentScreenshot');
  const allowed = order && (req.user.role === 'admin' || String(order.user) === String(req.user._id));
  if (!allowed || !sendPrivate(res, 'payments', order.paymentScreenshot)) throw new HttpError(404, 'Screenshot not found');
});

// POST /api/orders/:id/payment-proof  (multipart) - re-upload after the admin rejected the payment
const resubmitPaymentProof = asyncHandler(async (req, res) => {
  const file = req.file;
  try {
    const order = await findOwnOrder(req);
    if (!file) throw new HttpError(400, 'Please upload your payment screenshot');
    if (order.paymentStatus !== PAYMENT_STATUS.REJECTED || order.orderStatus !== S.PAYMENT_PENDING) {
      throw new HttpError(400, 'A new screenshot can only be uploaded after a payment was rejected');
    }
    const ref = str(req.body.paymentReference, 40);
    if (!REF_RE.test(ref)) throw new HttpError(400, 'Transaction reference can only contain letters, numbers and hyphens');

    const old = order.paymentScreenshot;
    order.paymentScreenshot = file.filename;
    if (ref) order.paymentReference = ref;
    order.paymentStatus = PAYMENT_STATUS.PENDING;
    order.paymentHistory.push({ action: 'RESUBMITTED', by: req.user._id, byName: req.user.name, at: new Date() });
    pushStatus(order, S.PAYMENT_PENDING, { by: req.user._id, role: 'user', note: 'New payment screenshot uploaded' });
    await order.save();
    removePrivate('payments', old);
    res.json({ order: userOrder(order) });
  } catch (err) {
    if (file) removePrivate('payments', file.filename);
    throw err;
  }
});

module.exports = { createOrder, getMyOrders, getMyOrder, getPaymentScreenshot, resubmitPaymentProof };
