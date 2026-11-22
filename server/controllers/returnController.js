const crypto = require('crypto');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const ReturnRequest = require('../models/ReturnRequest');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { removePrivate, sendPrivate } = require('../utils/files');
const { str } = require('../utils/validators');
const { returnRequest } = require('../utils/serializers');
const { pushStatus } = require('../services/orderService');
const {
  ORDER_STATUS: S, RETURN_TYPES, RETURN_REASONS, REASONS_NEEDING_PHOTOS, RETURN_WINDOW_DAYS,
} = require('../config/constants');

const newRequestId = () => `RR-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

// GET /api/returns/options
const getOptions = (req, res) => res.json({ reasons: RETURN_REASONS, types: RETURN_TYPES, windowDays: RETURN_WINDOW_DAYS, photoReasons: REASONS_NEEDING_PHOTOS });

// POST /api/returns  (multipart: images[] + orderId (mongo id), type, reason, description, items (JSON: [{itemId}]))
const createReturn = asyncHandler(async (req, res) => {
  const files = req.files || [];
  try {
    const { orderId, type, reason } = req.body;
    const description = str(req.body.description, 1000);
    if (!mongoose.isValidObjectId(orderId)) throw new HttpError(400, 'Please choose an order');
    if (!RETURN_TYPES.includes(type)) throw new HttpError(400, 'Choose return or exchange');
    if (!RETURN_REASONS.includes(reason)) throw new HttpError(400, 'Please select a reason');
    if (description.length < 5) throw new HttpError(400, 'Please describe the issue');
    if (REASONS_NEEDING_PHOTOS.includes(reason) && files.length < 1) throw new HttpError(400, 'Please upload at least one photo for this reason');

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) throw new HttpError(404, 'Order not found');
    if (order.orderStatus !== S.DELIVERED || !order.deliveredAt) throw new HttpError(400, 'Returns and exchanges are only available for delivered orders');
    const ageDays = (Date.now() - order.deliveredAt.getTime()) / 86400000;
    if (ageDays > RETURN_WINDOW_DAYS) throw new HttpError(400, `The ${RETURN_WINDOW_DAYS}-day window after delivery has passed. Please contact the boutique on WhatsApp.`);

    const open = await ReturnRequest.findOne({ order: order._id, status: { $in: ['PENDING', 'APPROVED'] } });
    if (open) throw new HttpError(409, 'There is already an active request for this order');
    if (type === 'EXCHANGE' && (await ReturnRequest.exists({ order: order._id, type: 'EXCHANGE', status: { $in: ['PENDING', 'APPROVED', 'COMPLETED'] } }))) {
      throw new HttpError(409, 'Only one exchange is allowed per order');
    }

    // Which items? (default: whole order). Item ids must belong to this order.
    let selected = order.items;
    if (req.body.items) {
      let ids;
      try { ids = JSON.parse(req.body.items); } catch { throw new HttpError(400, 'Invalid items'); }
      if (!Array.isArray(ids) || !ids.length) throw new HttpError(400, 'Select at least one item');
      selected = order.items.filter((i) => ids.map(String).includes(String(i._id)));
      if (selected.length !== new Set(ids.map(String)).size) throw new HttpError(400, 'Some selected items are not part of this order');
    }

    const request = await ReturnRequest.create({
      requestId: newRequestId(),
      user: req.user._id,
      order: order._id,
      orderId: order.orderId,
      type,
      items: selected.map((i) => ({ product: i.product, name: i.name, image: i.image, size: i.size, quantity: i.quantity })),
      reason,
      description,
      images: files.map((f) => f.path),
      history: [{ status: 'PENDING', note: 'Request submitted', by: req.user._id }],
    });

    if (type === 'RETURN') {
      pushStatus(order, S.RETURN_REQUESTED, { by: req.user._id, role: 'user', note: `Return requested (${request.requestId})` });
      await order.save();
    }
    res.status(201).json({ request: returnRequest(request) });
  } catch (err) {
    removePrivate('returns', files.map((f) => f.path));
    throw err;
  }
});

// GET /api/returns  (own requests)
const getMyReturns = asyncHandler(async (req, res) => {
  const list = await ReturnRequest.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ requests: list.map((r) => returnRequest(r)) });
});

// GET /api/returns/:id/images/:filename  (owner only)
const getMyReturnImage = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Image not found');
  const r = await ReturnRequest.findOne({ _id: req.params.id, user: req.user._id }).select('images');
  if (!r || !r.images.includes(req.params.filename) || !(await sendPrivate(res, 'returns', req.params.filename))) throw new HttpError(404, 'Image not found');
});

module.exports = { getOptions, createReturn, getMyReturns, getMyReturnImage };
