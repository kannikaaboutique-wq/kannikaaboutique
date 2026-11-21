const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: [true, 'Category is required'], index: true },
    images: {
      type: [String],
      validate: [(v) => v.length >= 1 && v.length <= 10, 'A product needs 1 to 10 images'],
    },
    sizes: { type: [String], default: [] },
    colors: { type: [String], default: [] },
    fabric: { type: String, trim: true, maxlength: 80, default: '' },
    price: { type: Number, required: [true, 'Price is required'], min: [1, 'Price must be greater than 0'] },
    offerPrice: { type: Number, min: 1, default: null }, // optional
    finalPrice: { type: Number, index: true }, // derived: offerPrice if set, else price
    inStock: { type: Boolean, default: true },
    // Units available. null = quantity not tracked (only the inStock flag is used).
    stock: { type: Number, min: 0, default: null },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

productSchema.virtual('discountPercent').get(function () {
  return this.offerPrice != null && this.offerPrice < this.price
    ? Math.round((1 - this.offerPrice / this.price) * 100)
    : 0;
});

// Purchasable right now: flagged in stock and, when stock is tracked, at least one unit left.
productSchema.virtual('isAvailable').get(function () {
  return this.inStock !== false && (this.stock == null || this.stock > 0);
});

productSchema.pre('validate', function (next) {
  if (this.offerPrice != null && this.offerPrice >= this.price) {
    this.invalidate('offerPrice', 'Offer price must be less than the price');
  }
  this.finalPrice = this.offerPrice != null ? this.offerPrice : this.price;
  next();
});

module.exports = mongoose.model('Product', productSchema);
