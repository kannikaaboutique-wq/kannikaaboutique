const mongoose = require('mongoose');
const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { addItem } = require('../services/cartService');

const FIELDS = 'name images price offerPrice finalPrice sizes colors inStock stock featured category';

const view = async (userId) => {
  const wl = await Wishlist.findOne({ user: userId }).populate({ path: 'products', select: FIELDS, populate: { path: 'category', select: 'name slug' } });
  const products = (wl ? wl.products : []).filter(Boolean); // drop products deleted by the admin
  return { products, ids: products.map((p) => String(p._id)) };
};

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid product');
};

// GET /api/wishlist
const getWishlist = asyncHandler(async (req, res) => res.json(await view(req.user._id)));

// POST /api/wishlist/:productId  ($addToSet => no duplicates, even with double clicks)
const addToWishlist = asyncHandler(async (req, res) => {
  checkId(req.params.productId);
  if (!(await Product.exists({ _id: req.params.productId }))) throw new HttpError(404, 'Product not found');
  await Wishlist.updateOne({ user: req.user._id }, { $addToSet: { products: req.params.productId } }, { upsert: true });
  res.status(201).json(await view(req.user._id));
});

// DELETE /api/wishlist/:productId
const removeFromWishlist = asyncHandler(async (req, res) => {
  checkId(req.params.productId);
  await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: req.params.productId } });
  res.json(await view(req.user._id));
});

// POST /api/wishlist/:productId/move-to-cart  { size, color?, quantity? }
const moveToCart = asyncHandler(async (req, res) => {
  checkId(req.params.productId);
  await addItem(req.user._id, { ...req.body, productId: req.params.productId });
  await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: req.params.productId } });
  res.json(await view(req.user._id));
});

module.exports = { getWishlist, addToWishlist, removeFromWishlist, moveToCart };
