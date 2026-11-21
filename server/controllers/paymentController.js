const Order = require('../models/Order');
const PaymentSettings = require('../models/PaymentSettings');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/payments/qr  (public) - what the checkout page shows. Never exposes anything but active details.
const getActiveQr = asyncHandler(async (req, res) => {
  const s = await PaymentSettings.getSingleton();
  const active = s.enabled && Boolean(s.qrImage);
  res.json({
    enabled: active,
    qrImage: active ? s.qrImage : '',
    upiId: active ? s.upiId : '',
    instructions: active ? s.instructions : '',
  });
});

// GET /api/payments/my  (logged in) - payment details for the user's own orders
const getMyPayments = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 })
    .select('orderId totalAmount paymentMethod paymentStatus paymentReference paymentRejectionReason paymentVerifiedAt orderStatus createdAt paymentScreenshot');
  res.json({
    payments: orders.map((o) => ({
      _id: o._id, orderId: o.orderId, amount: o.totalAmount, method: o.paymentMethod, status: o.paymentStatus,
      reference: o.paymentReference, rejectionReason: o.paymentRejectionReason, verifiedAt: o.paymentVerifiedAt,
      orderStatus: o.orderStatus, createdAt: o.createdAt, hasScreenshot: Boolean(o.paymentScreenshot),
    })),
  });
});

module.exports = { getActiveQr, getMyPayments };
