const mongoose = require('mongoose');
const Order = require('../models/Order');
const ReturnRequest = require('../models/ReturnRequest');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { sendPrivate } = require('../utils/files');
const { str } = require('../utils/validators');
const { returnRequest } = require('../utils/serializers');
const { pushStatus } = require('../services/orderService');
const { ORDER_STATUS: S, RETURN_TYPES, RETURN_STATUS } = require('../config/constants');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Allowed moves for a request
const NEXT = { PENDING: ['APPROVED', 'REJECTED'], APPROVED: ['COMPLETED', 'REJECTED'], REJECTED: [], COMPLETED: [] };

const find = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Request not found');
  const r = await ReturnRequest.findById(id).populate('user', 'name email phone');
  if (!r) throw new HttpError(404, 'Request not found');
  return r;
};

// GET /api/admin/returns?type=&status=&search=&page=
const getReturns = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.type) {
    if (!RETURN_TYPES.includes(req.query.type)) throw new HttpError(400, 'Invalid type');
    filter.type = req.query.type;
  }
  if (req.query.status) {
    if (!RETURN_STATUS.includes(req.query.status)) throw new HttpError(400, 'Invalid status');
    filter.status = req.query.status;
  }
  const search = str(req.query.search, 60);
  if (search) {
    const rx = { $regex: escapeRegex(search), $options: 'i' };
    filter.$or = [{ orderId: rx }, { requestId: rx }];
  }
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const [list, total] = await Promise.all([
    ReturnRequest.find(filter).populate('user', 'name email phone').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    ReturnRequest.countDocuments(filter),
  ]);
  res.json({ requests: list.map((r) => returnRequest(r, { admin: true })), total, page, pages: Math.ceil(total / limit) });
});

// GET /api/admin/returns/:id
const getReturn = asyncHandler(async (req, res) => res.json({ request: returnRequest(await find(req.params.id), { admin: true }) }));

// PATCH /api/admin/returns/:id  { status, rejectionReason?, adminNote? }
const updateReturn = asyncHandler(async (req, res) => {
  const r = await find(req.params.id);
  const status = String(req.body.status || '');
  if (!RETURN_STATUS.includes(status)) throw new HttpError(400, 'Invalid status');
  if (!NEXT[r.status].includes(status)) throw new HttpError(400, `A ${r.status.toLowerCase()} request cannot be changed to ${status.toLowerCase()}`);

  const adminNote = str(req.body.adminNote, 500);
  const reason = str(req.body.rejectionReason, 300);
  if (status === 'REJECTED' && reason.length < 3) throw new HttpError(400, 'Please enter a reason for rejecting this request');

  r.status = status;
  if (status === 'REJECTED') r.rejectionReason = reason;
  if (adminNote) r.adminNote = adminNote;
  r.history.push({ status, note: status === 'REJECTED' ? reason : adminNote, by: req.user._id });
  await r.save();

  // A rejected return puts the order back to "Delivered". (Refunds are done manually, then the order is marked Refunded.)
  if (status === 'REJECTED' && r.type === 'RETURN') {
    const order = await Order.findById(r.order);
    if (order && order.orderStatus === S.RETURN_REQUESTED) {
      pushStatus(order, S.DELIVERED, { by: req.user._id, role: 'admin', note: `Return request rejected: ${reason}` });
      await order.save();
    }
  }
  res.json({ request: returnRequest(r, { admin: true }) });
});

// GET /api/admin/returns/:id/images/:filename
const getImage = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Image not found');
  const r = await ReturnRequest.findById(req.params.id).select('images');
  if (!r || !r.images.includes(req.params.filename) || !(await sendPrivate(res, 'returns', req.params.filename))) throw new HttpError(404, 'Image not found');
});

module.exports = { getReturns, getReturn, updateReturn, getImage };
