const mongoose = require('mongoose');
const { RETURN_TYPES, RETURN_STATUS, RETURN_REASONS } = require('../config/constants');

const { Schema } = mongoose;

const returnSchema = new Schema(
  {
    requestId: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    orderId: { type: String, required: true }, // human readable order id
    type: { type: String, enum: RETURN_TYPES, required: true },
    items: [
      {
        _id: false,
        product: { type: Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        image: String,
        size: { type: String, default: '' },
        quantity: { type: Number, min: 1 },
      },
    ],
    reason: { type: String, enum: RETURN_REASONS, required: true },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    images: { type: [String], default: [] }, // filenames inside server/private-uploads/returns
    status: { type: String, enum: RETURN_STATUS, default: 'PENDING', index: true },
    rejectionReason: { type: String, default: '' },
    adminNote: { type: String, default: '' },
    history: [
      {
        _id: false,
        status: String,
        note: { type: String, default: '' },
        by: { type: Schema.Types.ObjectId, ref: 'User', default: null },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ReturnRequest', returnSchema);
