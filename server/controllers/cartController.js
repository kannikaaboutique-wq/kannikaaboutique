const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { loadCart, cartView, addItem, getOrCreateCart, parseQty } = require('../services/cartService');

// GET /api/cart
const getCart = asyncHandler(async (req, res) => {
  res.json(cartView(await loadCart(req.user._id)));
});

// POST /api/cart/items  { productId, size, color?, quantity? }
const addToCart = asyncHandler(async (req, res) => {
  await addItem(req.user._id, req.body);
  res.status(201).json(cartView(await loadCart(req.user._id)));
});

// PUT /api/cart/items/:itemId  { quantity }
const updateCartItem = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.itemId)) throw new HttpError(400, 'Invalid item');
  const quantity = parseQty(req.body.quantity, NaN);
  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (!item) throw new HttpError(404, 'Item not found in your cart');

  const product = await Product.findById(item.product);
  if (!product) throw new HttpError(409, 'This product is no longer available');
  if (product.stock != null) {
    const others = cart.items
      .filter((i) => String(i.product) === String(product._id) && i !== item)
      .reduce((n, i) => n + i.quantity, 0);
    if (others + quantity > product.stock) throw new HttpError(409, `Only ${product.stock} left in stock`);
  }
  item.quantity = quantity;
  await cart.save();
  res.json(cartView(await loadCart(req.user._id)));
});

// DELETE /api/cart/items/:itemId
const removeCartItem = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.itemId)) throw new HttpError(400, 'Invalid item');
  await Cart.updateOne({ user: req.user._id }, { $pull: { items: { _id: req.params.itemId } } });
  res.json(cartView(await loadCart(req.user._id)));
});

// DELETE /api/cart
const clearCart = asyncHandler(async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  res.json(cartView(await loadCart(req.user._id)));
});

module.exports = { getCart, addToCart, updateCartItem, removeCartItem, clearCart };
