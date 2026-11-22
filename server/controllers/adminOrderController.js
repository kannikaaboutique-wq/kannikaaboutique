const mongoose = require('mongoose');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { sendPrivate } = require('../utils/files');
const { adminOrder } = require('../utils/serializers');
const { changeStatus } = require('../services/orderService');
const { str } = require('../utils/validators');
const { ORDER_STATUS: S, PAYMENT_STATUS } = require('../config/constants');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const endOfDay = (d) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; };
const parseDate = (v) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))) return null;
  const d = new Date(`${v}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
};

// Shared by the Orders and Payments lists.
const buildOrderFilter = (query) => {
  const filter = {};
  const search = str(query.search, 60);
  if (search) {
    const rx = { $regex: escapeRegex(search), $options: 'i' };
    filter.$or = [{ orderId: rx }, { 'customer.name': rx }, { 'customer.mobile': rx }];
  }
  if (query.paymentStatus) {
    if (!Object.values(PAYMENT_STATUS).includes(String(query.paymentStatus))) throw new HttpError(400, 'Invalid payment status filter');
    filter.paymentStatus = String(query.paymentStatus);
  }
  if (query.orderStatus) {
    if (!Object.values(S).includes(String(query.orderStatus))) throw new HttpError(400, 'Invalid order status filter');
    filter.orderStatus = String(query.orderStatus);
  }
  // date = single day; from / to = range (YYYY-MM-DD, server time zone)
  const single = parseDate(query.date);
  const from = parseDate(query.from);
  const to = parseDate(query.to);
  if (single) filter.createdAt = { $gte: startOfDay(single), $lte: endOfDay(single) };
  else if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = startOfDay(from);
    if (to) filter.createdAt.$lte = endOfDay(to);
  }
  return filter;
};

const listOrders = async (req, res, extra = {}) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const filter = { ...buildOrderFilter(req.query), ...extra };
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ orders: orders.map(adminOrder), total, page, pages: Math.ceil(total / limit) });
};

const findOrder = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Order not found');
  const order = await Order.findById(id);
  if (!order) throw new HttpError(404, 'Order not found');
  return order;
};

// GET /api/admin/orders
const getOrders = asyncHandler((req, res) => listOrders(req, res));

// GET /api/admin/orders/stats  - single aggregation for the dashboard
const getStats = asyncHandler(async (req, res) => {
  const today = startOfDay(new Date());
  const [row] = await Order.aggregate([
    {
      $facet: {
        total: [{ $count: 'n' }],
        today: [{ $match: { createdAt: { $gte: today } } }, { $count: 'n' }],
        pendingPayments: [{ $match: { paymentStatus: PAYMENT_STATUS.PENDING, orderStatus: { $nin: [S.CANCELLED] } } }, { $count: 'n' }],
        verifiedPayments: [{ $match: { paymentStatus: PAYMENT_STATUS.VERIFIED } }, { $count: 'n' }],
        processing: [{ $match: { orderStatus: S.PROCESSING } }, { $count: 'n' }],
        dispatched: [{ $match: { orderStatus: { $in: [S.DISPATCHED, S.OUT_FOR_DELIVERY] } } }, { $count: 'n' }],
        delivered: [{ $match: { orderStatus: S.DELIVERED } }, { $count: 'n' }],
        cancelled: [{ $match: { orderStatus: S.CANCELLED } }, { $count: 'n' }],
        // Sales = money actually received and kept: verified payments on orders that were not cancelled/refunded
        sales: [
          { $match: { paymentStatus: PAYMENT_STATUS.VERIFIED, orderStatus: { $nin: [S.CANCELLED, S.REFUNDED] } } },
          { $group: { _id: null, sum: { $sum: '$totalAmount' } } },
        ],
      },
    },
  ]);
  const n = (k) => row[k][0]?.n || 0;
  res.json({
    totalOrders: n('total'),
    todaysOrders: n('today'),
    pendingPayments: n('pendingPayments'),
    verifiedPayments: n('verifiedPayments'),
    processingOrders: n('processing'),
    dispatchedOrders: n('dispatched'),
    deliveredOrders: n('delivered'),
    cancelledOrders: n('cancelled'),
    totalSales: row.sales[0]?.sum || 0,
  });
});

// GET /api/admin/orders/:id
const getOrder = asyncHandler(async (req, res) => {
  const order = await findOrder(req.params.id);
  res.json({ order: adminOrder(order) });
});

// PATCH /api/admin/orders/:id/status  { status, note }
const updateStatus = asyncHandler(async (req, res) => {
  const status = String(req.body.status || '');
  if (!Object.values(S).includes(status)) throw new HttpError(400, 'Invalid order status');
  const order = await findOrder(req.params.id);
  await changeStatus(order, status, { admin: req.user, note: str(req.body.note, 300) });
  await order.save();
  res.json({ order: adminOrder(order) });
});

// GET /api/admin/orders/:id/payment-screenshot
const getScreenshot = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Screenshot not found');
  const order = await Order.findById(req.params.id).select('paymentScreenshot');
  if (!order || !(await sendPrivate(res, 'payments', order.paymentScreenshot))) throw new HttpError(404, 'Screenshot not found');
});

module.exports = { getOrders, getStats, getOrder, updateStatus, getScreenshot, listOrders, findOrder };
