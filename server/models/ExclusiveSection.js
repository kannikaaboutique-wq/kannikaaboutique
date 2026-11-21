const mongoose = require('mongoose');

// Singleton document (key = "default") for the "Exclusive Kannikaa" homepage section.
const exclusiveSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    image: { type: String, default: '' },
    heading: { type: String, trim: true, maxlength: 100, default: '' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    buttonLabel: { type: String, trim: true, maxlength: 30, default: '' },
    redirectUrl: { type: String, trim: true, maxlength: 500, default: '' },
    enabled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

exclusiveSchema.statics.getSingleton = async function () {
  return (await this.findOne({ key: 'default' })) || this.create({ key: 'default' });
};

module.exports = mongoose.model('ExclusiveSection', exclusiveSchema);
