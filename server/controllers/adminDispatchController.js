const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { str, isSafeUrl } = require('../utils/validators');
const { adminOrder } = require('../utils/serializers');
const { changeStatus } = require('../services/orderService');
const { findOrder } = require('./adminOrderController');
const { ORDER_STATUS: S, PAYMENT_STATUS } = require('../config/constants');

const FULFILMENT = [S.PROCESSING, S.PACKED, S.DISPATCHED, S.OUT_FOR_DELIVERY, S.DELIVERED];
const ACTIVE = [S.PAYMENT_VERIFIED, ...FULFILMENT];

const toDate = (v, label) => {
  if (v === undefined) return undefined;
  if (v === '' || v === null) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw new HttpError(400, `${label} is not a valid date`);
  return d;
};

// PATCH /api/admin/dispatch/:id
// { status?, courierPartner?, trackingNumber?, trackingUrl?, dispatchDate?, estimatedDelivery?, note? }
const updateDispatch = asyncHandler(async (req, res) => {
  const order = await findOrder(req.params.id);
  if (order.paymentStatus !== PAYMENT_STATUS.VERIFIED) throw new HttpError(400, 'Verify the payment before managing dispatch');
  if (!ACTIVE.includes(order.orderStatus)) throw new HttpError(400, 'Dispatch details cannot be changed for this order');

  const { status } = req.body;
  if (status !== undefined && status !== '' && !FULFILMENT.includes(status)) throw new HttpError(400, 'Invalid dispatch status');

  const b = req.body;
  if (b.courierPartner !== undefined) order.dispatch.courierPartner = str(b.courierPartner, 80);
  if (b.trackingNumber !== undefined) order.dispatch.trackingNumber = str(b.trackingNumber, 80);
  if (b.trackingUrl !== undefined) {
    const url = str(b.trackingUrl, 500);
    if (url && !/^https?:\/\//i.test(url)) throw new HttpError(400, 'Tracking URL must start with http:// or https://');
    if (url && !isSafeUrl(url)) throw new HttpError(400, 'Tracking URL is not valid');
    order.dispatch.trackingUrl = url;
  }
  const dispatchDate = toDate(b.dispatchDate, 'Dispatch date');
  const eta = toDate(b.estimatedDelivery, 'Estimated delivery date');
  if (dispatchDate !== undefined) order.dispatch.dispatchDate = dispatchDate;
  if (eta !== undefined) order.dispatch.estimatedDelivery = eta;

  if (status && status !== order.orderStatus) {
    if (status === S.DISPATCHED && !order.dispatch.dispatchDate) order.dispatch.dispatchDate = new Date();
    await changeStatus(order, status, { admin: req.user, note: str(b.note, 300) });
  }
  await order.save();
  res.json({ order: adminOrder(order) });
});

module.exports = { updateDispatch };
