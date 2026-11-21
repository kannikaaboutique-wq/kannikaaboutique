const mongoose = require('mongoose');

// Singleton document (key = "default") holding the boutique's manual UPI details.
const paymentSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    qrImage: { type: String, default: '' }, // "/uploads/qr/xxx.jpg"
    upiId: { type: String, trim: true, maxlength: 80, default: '' },
    instructions: { type: String, trim: true, maxlength: 1500, default: '' },
    enabled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

paymentSettingsSchema.statics.getSingleton = async function () {
  return (await this.findOne({ key: 'default' })) || this.create({ key: 'default' });
};

module.exports = mongoose.model('PaymentSettings', paymentSettingsSchema);
