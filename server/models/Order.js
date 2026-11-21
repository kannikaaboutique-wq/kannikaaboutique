const mongoose = require('mongoose');
const { ORDER_STATUS, PAYMENT_STATUS } = require('../config/constants');

const { Schema } = mongoose;

const itemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    size: { type: String, default: '' },
    color: { type: String, default: '' },
    unitPrice: { type: Number, required: true, min: 0 }, // price at the time of purchase
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: true }
);

const statusEntry = new Schema(
  {
    status: { type: String, enum: Object.values(ORDER_STATUS), required: true },
    note: { type: String, default: '' },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    changedByRole: { type: String, enum: ['user', 'admin', 'system'], default: 'system' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

// Audit trail for every payment action (kept for admins only).
const paymentEntry = new Schema(
  {
    action: { type: String, enum: ['SUBMITTED', 'RESUBMITTED', 'APPROVED', 'REJECTED', 'REFUNDED'], required: true },
    by: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    byName: { type: String, default: '' },
    reason: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customer: {
      name: { type: String, required: true },
      mobile: { type: String, required: true },
      email: { type: String, required: true },
    },
    shippingAddress: {
      doorNo: String, street: String, area: String, city: String, district: String,
      state: String, pincode: String, landmark: { type: String, default: '' },
      deliveryInstructions: { type: String, default: '' },
    },
    items: { type: [itemSchema], validate: [(v) => v.length > 0, 'An order needs at least one item'] },
    subtotal: { type: Number, required: true, min: 0 },
    shippingCharge: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },

    paymentMethod: { type: String, enum: ['MANUAL_UPI'], default: 'MANUAL_UPI' },
    paymentScreenshot: { type: String, default: '' }, // filename inside server/private-uploads/payments
    paymentReference: { type: String, default: '' }, // optional UTR / transaction id typed by the customer
    paymentStatus: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.PENDING, index: true },
    paymentRejectionReason: { type: String, default: '' },
    paymentVerifiedAt: { type: Date, default: null },
    paymentHistory: { type: [paymentEntry], default: [] },

    orderStatus: { type: String, enum: Object.values(ORDER_STATUS), default: ORDER_STATUS.PAYMENT_PENDING, index: true },
    statusHistory: { type: [statusEntry], default: [] },

    dispatch: {
      courierPartner: { type: String, default: '' },
      trackingNumber: { type: String, default: '' },
      trackingUrl: { type: String, default: '' },
      dispatchDate: { type: Date, default: null },
      estimatedDelivery: { type: Date, default: null },
    },
    deliveredAt: { type: Date, default: null },
    stockRestored: { type: Boolean, default: false },

    // Sent by the checkout page so a double click / retry can never create two orders.
    idempotencyKey: { type: String },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index(
  { user: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);

module.exports = mongoose.model('Order', orderSchema);
