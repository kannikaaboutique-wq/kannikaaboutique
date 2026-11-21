const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { removeUploads } = require('../utils/files');
const { MAX_PRODUCT_IMAGES } = require('../middleware/uploadMiddleware');

const toPath = (file) => `/uploads/products/${file.filename}`;
const toBool = (v) => v === true || v === 'true' || v === 'on' || v === '1';
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Accepts a JSON array string, comma list, or repeated fields -> clean unique string array
const parseList = (v) => {
  if (v === undefined) return undefined;
  let arr = v;
  if (typeof v === 'string') {
    try { arr = JSON.parse(v); } catch { arr = v.split(','); }
  }
  if (!Array.isArray(arr)) arr = [arr];
  return [...new Set(arr.map((s) => String(s).trim()).filter(Boolean))].slice(0, 20);
};

// '' / null / undefined -> null (used to clear the optional offer)
const toOptionalNumber = (v) => (v === undefined || v === null || v === '' || v === 'null' ? null : Number(v));

const checkPrices = (price, offerPrice) => {
  if (!Number.isFinite(price) || price <= 0) throw new HttpError(400, 'Enter a valid price greater than 0');
  if (offerPrice !== null && (!Number.isFinite(offerPrice) || offerPrice <= 0 || offerPrice >= price)) {
    throw new HttpError(400, 'Offer price must be a number greater than 0 and less than the price');
  }
};

// '' / null / undefined -> null (stock not tracked); otherwise a whole number >= 0
const parseStock = (v) => {
  if (v === undefined || v === null || v === '' || v === 'null') return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) throw new HttpError(400, 'Stock must be a whole number (0 or more)');
  return n;
};

const ensureCategory = async (id) => {
  if (!mongoose.isValidObjectId(id) || !(await Category.exists({ _id: id }))) {
    throw new HttpError(400, 'Please choose a valid category');
  }
};

// GET /api/products (public)
// ?category=<id|slug>&search=&featured=true&offer=true&minPrice=&maxPrice=&sort=newest|price_asc|price_desc&page=&limit=
const getProducts = asyncHandler(async (req, res) => {
  const { category, search, featured, offer, minPrice, maxPrice, sort = 'newest' } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 60);

  const filter = {};
  if (category) {
    let id = category;
    if (!mongoose.isValidObjectId(category)) {
      const cat = await Category.findOne({ slug: String(category).toLowerCase() }).select('_id');
      id = cat ? cat._id : null;
    }
    if (!id) return res.json({ products: [], total: 0, page, pages: 0 });
    filter.category = id;
  }
  if (search) filter.name = { $regex: escapeRegex(String(search).trim()), $options: 'i' };
  if (featured === 'true') filter.featured = true;
  if (offer === 'true') filter.offerPrice = { $ne: null };
  if (minPrice || maxPrice) {
    filter.finalPrice = {};
    if (Number(minPrice) > 0) filter.finalPrice.$gte = Number(minPrice);
    if (Number(maxPrice) > 0) filter.finalPrice.$lte = Number(maxPrice);
    if (!Object.keys(filter.finalPrice).length) delete filter.finalPrice;
  }

  const sortMap = { newest: { _id: -1 }, price_asc: { finalPrice: 1, _id: -1 }, price_desc: { finalPrice: -1, _id: -1 } };
  const [products, total] = await Promise.all([
    Product.find(filter).populate('category', 'name slug').sort(sortMap[sort] || sortMap.newest).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ products, total, page, pages: Math.ceil(total / limit) });
});

// GET /api/products/:id (public)
const getProduct = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid id');
  const product = await Product.findById(req.params.id).populate('category', 'name slug');
  if (!product) throw new HttpError(404, 'Product not found');
  res.json(product);
});

// POST /api/products (admin) – multipart: images[] (1-10) + fields
const createProduct = asyncHandler(async (req, res) => {
  const files = req.files || [];
  try {
    const name = String(req.body.name || '').trim();
    if (!name) throw new HttpError(400, 'Product name is required');
    await ensureCategory(req.body.category);
    const price = Number(req.body.price);
    const offerPrice = toOptionalNumber(req.body.offerPrice);
    checkPrices(price, offerPrice);
    if (!files.length) throw new HttpError(400, 'Please upload at least one product image');

    const product = await Product.create({
      name,
      description: String(req.body.description || '').trim(),
      category: req.body.category,
      images: files.map(toPath),
      sizes: parseList(req.body.sizes) || [],
      colors: parseList(req.body.colors) || [],
      fabric: String(req.body.fabric || '').trim(),
      price,
      offerPrice,
      inStock: req.body.inStock === undefined ? true : toBool(req.body.inStock),
      stock: parseStock(req.body.stock),
      featured: toBool(req.body.featured),
    });
    res.status(201).json(await product.populate('category', 'name slug'));
  } catch (err) {
    removeUploads(files.map(toPath));
    throw err;
  }
});

// PUT /api/products/:id (admin)
// keepImages = JSON array of existing image paths to keep; new files are appended (max 10 total).
const updateProduct = asyncHandler(async (req, res) => {
  const files = req.files || [];
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid id');
    const product = await Product.findById(req.params.id);
    if (!product) throw new HttpError(404, 'Product not found');

    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) throw new HttpError(400, 'Product name is required');
      product.name = name;
    }
    if (req.body.category !== undefined) { await ensureCategory(req.body.category); product.category = req.body.category; }
    if (req.body.description !== undefined) product.description = String(req.body.description).trim();
    if (req.body.fabric !== undefined) product.fabric = String(req.body.fabric).trim();
    if (req.body.sizes !== undefined) product.sizes = parseList(req.body.sizes);
    if (req.body.colors !== undefined) product.colors = parseList(req.body.colors);
    if (req.body.inStock !== undefined) product.inStock = toBool(req.body.inStock);
    if (req.body.stock !== undefined) product.stock = parseStock(req.body.stock);
    if (req.body.featured !== undefined) product.featured = toBool(req.body.featured);

    const price = req.body.price !== undefined ? Number(req.body.price) : product.price;
    const offerPrice = req.body.offerPrice !== undefined ? toOptionalNumber(req.body.offerPrice) : product.offerPrice;
    checkPrices(price, offerPrice);
    product.price = price;
    product.offerPrice = offerPrice;

    const keepRequested = parseList(req.body.keepImages);
    const kept = keepRequested === undefined ? product.images : product.images.filter((img) => keepRequested.includes(img));
    const removed = product.images.filter((img) => !kept.includes(img));
    const finalImages = [...kept, ...files.map(toPath)];
    if (finalImages.length < 1) throw new HttpError(400, 'A product needs at least one image');
    if (finalImages.length > MAX_PRODUCT_IMAGES) throw new HttpError(400, `A product can have at most ${MAX_PRODUCT_IMAGES} images`);
    product.images = finalImages;

    await product.save();
    removeUploads(removed);
    res.json(await product.populate('category', 'name slug'));
  } catch (err) {
    removeUploads(files.map(toPath));
    throw err;
  }
});

// DELETE /api/products/:id (admin)
const deleteProduct = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid id');
  const product = await Product.findById(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found');
  removeUploads(product.images);
  await product.deleteOne();
  res.json({ message: 'Product deleted', id: product._id });
});

module.exports = { getProducts, getProduct, createProduct, updateProduct, deleteProduct };
