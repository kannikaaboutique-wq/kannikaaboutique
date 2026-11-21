const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { str } = require('../utils/validators');
const { adminOrder } = require('../utils/serializers');
const { pushStatus } = require('../services/orderService');
const { listOrders, findOrder } = require('./adminOrderController');
const { ORDER_STATUS: S, PAYMENT_STATUS: P } = require('../config/constants');

// GET /api/admin/payments  - verification queue (defaults to payments waiting for review)
const getPayments = asyncHandler(async (req, res) => {
  if (!req.query.paymentStatus) req.query.paymentStatus = P.PENDING;
  if (req.query.paymentStatus === 'ALL') delete req.query.paymentStatus;
  return listOrders(req, res);
});

// POST /api/admin/payments/:id/approve  { note? }
const approvePayment = asyncHandler(async (req, res) => {
  const order = await findOrder(req.params.id);
  if (order.paymentStatus === P.VERIFIED) throw new HttpError(409, 'This payment is already verified');
  if (order.paymentStatus === P.REFUNDED) throw new HttpError(400, 'This payment has been refunded');
  if ([S.CANCELLED, S.REFUNDED].includes(order.orderStatus)) throw new HttpError(400, 'This order is cancelled');
  if (!order.paymentScreenshot) throw new HttpError(400, 'No payment screenshot to verify');

  order.paymentStatus = P.VERIFIED;
  order.paymentVerifiedAt = new Date();
  order.paymentRejectionReason = '';
  order.paymentHistory.push({ action: 'APPROVED', by: req.user._id, byName: req.user.name, reason: str(req.body.note, 300), at: new Date() });
  if ([S.PLACED, S.PAYMENT_PENDING].includes(order.orderStatus)) {
    pushStatus(order, S.PAYMENT_VERIFIED, { by: req.user._id, role: 'admin', note: 'Payment verified' });
  }
  await order.save();
  res.json({ order: adminOrder(order) });
});

// POST /api/admin/payments/:id/reject  { reason }  - reason is mandatory and shown to the customer
const rejectPayment = asyncHandler(async (req, res) => {
  const reason = str(req.body.reason, 300);
  if (reason.length < 3) throw new HttpError(400, 'Please enter a reason for rejecting the payment');
  const order = await findOrder(req.params.id);
  if (order.paymentStatus !== P.PENDING) throw new HttpError(409, 'Only payments waiting for verification can be rejected');
  if (order.orderStatus !== S.PAYMENT_PENDING) throw new HttpError(400, 'This order is no longer waiting for payment');

  order.paymentStatus = P.REJECTED;
  order.paymentRejectionReason = reason;
  order.paymentHistory.push({ action: 'REJECTED', by: req.user._id, byName: req.user.name, reason, at: new Date() });
  pushStatus(order, S.PAYMENT_PENDING, { by: req.user._id, role: 'admin', note: `Payment rejected: ${reason}` });
  await order.save();
  res.json({ order: adminOrder(order) });
});

module.exports = { getPayments, approvePayment, rejectPayment };
