const mongoose = require('mongoose');
const Carousel = require('../models/Carousel');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { removeUploads } = require('../utils/files');

// GET /api/carousel  (public)
const getCarousel = asyncHandler(async (req, res) => {
  const items = await Carousel.find().sort({ _id: -1 });
  res.json(items);
});

// POST /api/carousel  (admin)
const addCarouselImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Please select an image to upload');
  try {
    const item = await Carousel.create({ image: req.file.path });
    res.status(201).json(item);
  } catch (err) {
    removeUploads([req.file.path]);
    throw err;
  }
});

// DELETE /api/carousel/:id  (admin)
const deleteCarouselImage = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid id');
  const item = await Carousel.findById(req.params.id);
  if (!item) throw new HttpError(404, 'Carousel image not found');

  removeUploads([item.image]);
  await item.deleteOne();
  res.json({ message: 'Carousel image deleted', id: item._id });
});

module.exports = { getCarousel, addCarouselImage, deleteCarouselImage };
