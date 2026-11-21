const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const HttpError = require('../utils/httpError');
const { unitPrice, computeTotals } = require('../utils/pricing');
const { FREE_SHIPPING_ABOVE, SHIPPING_CHARGE, MAX_CART_QTY_PER_LINE } = require('../config/constants');

// Atomic upsert so two simultaneous requests can never create two carts for one user.
const getOrCreateCart = (userId) =>
  Cart.findOneAndUpdate({ user: userId }, { $setOnInsert: { user: userId, items: [] } }, { upsert: true, new: true });

const lineIssue = (product, item, qtyByProduct) => {
  if (!product) return 'This product is no longer available';
  if (product.inStock === false || (product.stock != null && product.stock <= 0)) return 'Out of stock';
  if (product.stock != null && qtyByProduct.get(String(product._id)) > product.stock) return `Only ${product.stock} left in stock`;
  if (product.sizes.length > 0 && !product.sizes.includes(item.size)) return 'Selected size is no longer available';
  return null;
};

// Loads the user's cart with live product data and server-side totals.
const loadCart = async (userId) => {
  const cart = await getOrCreateCart(userId);
  await cart.populate('items.product');

  const qtyByProduct = new Map();
  cart.items.forEach((i) => {
    if (i.product) qtyByProduct.set(String(i.product._id), (qtyByProduct.get(String(i.product._id)) || 0) + i.quantity);
  });

  const lines = cart.items.map((item) => {
    const p = item.product;
    const price = p ? unitPrice(p) : 0;
    return {
      item,
      product: p,
      itemId: item._id,
      productId: p ? p._id : null,
      name: p ? p.name : 'Unavailable product',
      image: p ? p.images[0] : '',
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      unitPrice: price,
      mrp: p ? p.price : 0,
      lineTotal: price * item.quantity,
      maxQty: p && p.stock != null ? p.stock : null,
      issue: lineIssue(p, item, qtyByProduct),
    };
  });

  const totals = computeTotals(lines);
  return { cart, lines, ...totals, hasIssues: lines.some((l) => l.issue) };
};

const cartView = (c) => ({
  items: c.lines.map(({ item, product, ...rest }) => rest),
  itemCount: c.lines.reduce((n, l) => n + l.quantity, 0),
  subtotal: c.subtotal,
  shippingCharge: c.shippingCharge,
  totalAmount: c.totalAmount,
  shippingFee: SHIPPING_CHARGE,
  freeShippingAbove: FREE_SHIPPING_ABOVE,
  amountToFreeShipping: c.subtotal > 0 && c.subtotal <= FREE_SHIPPING_ABOVE ? FREE_SHIPPING_ABOVE + 1 - c.subtotal : 0,
  hasIssues: c.hasIssues,
});

const parseQty = (v, fallback = 1) => {
  const n = v === undefined || v === '' ? fallback : Number(v);
  if (!Number.isInteger(n) || n < 1 || n > MAX_CART_QTY_PER_LINE) {
    throw new HttpError(400, `Quantity must be a whole number between 1 and ${MAX_CART_QTY_PER_LINE}`);
  }
  return n;
};

// Shared by the cart route and "move wishlist item to cart".
const addItem = async (userId, { productId, size, color, quantity }) => {
  if (!mongoose.isValidObjectId(productId)) throw new HttpError(400, 'Invalid product');
  const product = await Product.findById(productId);
  if (!product) throw new HttpError(404, 'Product not found');
  if (!product.isAvailable) throw new HttpError(409, 'This product is out of stock');

  const qty = parseQty(quantity);
  const cleanSize = String(size ?? '').trim();
  const cleanColor = String(color ?? '').trim();
  if (product.sizes.length > 0) {
    if (!cleanSize) throw new HttpError(400, 'Please select a size');
    if (!product.sizes.includes(cleanSize)) throw new HttpError(400, 'Selected size is not available');
  }
  if (cleanColor && !product.colors.includes(cleanColor)) throw new HttpError(400, 'Selected colour is not available');
  const finalSize = product.sizes.length > 0 ? cleanSize : '';

  const cart = await getOrCreateCart(userId);
  const existing = cart.items.find((i) => String(i.product) === String(product._id) && i.size === finalSize && i.color === cleanColor);
  const newQty = (existing ? existing.quantity : 0) + qty;
  if (newQty > MAX_CART_QTY_PER_LINE) throw new HttpError(400, `You can add at most ${MAX_CART_QTY_PER_LINE} of one item`);

  if (product.stock != null) {
    const others = cart.items
      .filter((i) => String(i.product) === String(product._id) && i !== existing)
      .reduce((n, i) => n + i.quantity, 0);
    if (others + newQty > product.stock) throw new HttpError(409, `Only ${product.stock} left in stock`);
  }

  if (existing) existing.quantity = newQty;
  else cart.items.push({ product: product._id, size: finalSize, color: cleanColor, quantity: newQty });
  await cart.save();
};

module.exports = { getOrCreateCart, loadCart, cartView, addItem, parseQty };
