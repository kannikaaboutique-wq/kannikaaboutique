const { SHIPPING_CHARGE, FREE_SHIPPING_ABOVE } = require('../config/constants');

// Price actually charged for one unit (offer price when valid, else the normal price).
const unitPrice = (product) =>
  product.offerPrice != null && product.offerPrice < product.price ? product.offerPrice : product.price;

// ₹70 flat, free when subtotal is above ₹1,999. Empty cart => no shipping.
const shippingFor = (subtotal) => {
  if (!(subtotal > 0)) return 0;
  return subtotal > FREE_SHIPPING_ABOVE ? 0 : SHIPPING_CHARGE;
};

const computeTotals = (lines) => {
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const shippingCharge = shippingFor(subtotal);
  return { subtotal, shippingCharge, totalAmount: subtotal + shippingCharge };
};

module.exports = { unitPrice, shippingFor, computeTotals };
