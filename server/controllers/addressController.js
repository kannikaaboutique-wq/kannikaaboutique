const mongoose = require('mongoose');
const Address = require('../models/Address');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { cleanAddress, str } = require('../utils/validators');
const { MAX_ADDRESSES } = require('../config/constants');

const findOwn = async (req) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid id');
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) throw new HttpError(404, 'Address not found');
  return address;
};

// GET /api/addresses
const getAddresses = asyncHandler(async (req, res) => {
  res.json(await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 }));
});

// POST /api/addresses
const createAddress = asyncHandler(async (req, res) => {
  const data = cleanAddress(req.body);
  const count = await Address.countDocuments({ user: req.user._id });
  if (count >= MAX_ADDRESSES) throw new HttpError(400, `You can save up to ${MAX_ADDRESSES} addresses`);
  const makeDefault = count === 0 || req.body.isDefault === true || req.body.isDefault === 'true';
  if (makeDefault) await Address.updateMany({ user: req.user._id }, { isDefault: false });
  const address = await Address.create({ ...data, label: str(req.body.label, 30), user: req.user._id, isDefault: makeDefault });
  res.status(201).json(address);
});

// PUT /api/addresses/:id
const updateAddress = asyncHandler(async (req, res) => {
  const address = await findOwn(req);
  Object.assign(address, cleanAddress(req.body), { label: str(req.body.label, 30) });
  if (req.body.isDefault === true || req.body.isDefault === 'true') {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
    address.isDefault = true;
  }
  await address.save();
  res.json(address);
});

// PATCH /api/addresses/:id/default
const setDefaultAddress = asyncHandler(async (req, res) => {
  const address = await findOwn(req);
  await Address.updateMany({ user: req.user._id }, { isDefault: false });
  address.isDefault = true;
  await address.save();
  res.json(address);
});

// DELETE /api/addresses/:id
const deleteAddress = asyncHandler(async (req, res) => {
  const address = await findOwn(req);
  await address.deleteOne();
  if (address.isDefault) {
    const next = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 });
    if (next) { next.isDefault = true; await next.save(); }
  }
  res.json({ message: 'Address deleted', id: address._id });
});

module.exports = { getAddresses, createAddress, updateAddress, setDefaultAddress, deleteAddress };
