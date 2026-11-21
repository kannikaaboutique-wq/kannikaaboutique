const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Carousel = require('../models/Carousel');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { UPLOAD_DIR } = require('../middleware/uploadMiddleware');

const removeFile = (file) => {
  if (!file) return;
  fs.unlink(file, () => {}); // ignore errors (file may already be gone)
};

// GET /api/carousel  (public)
const getCarousel = asyncHandler(async (req, res) => {
  const items = await Carousel.find().sort({ _id: -1 });
  res.json(items);
});

// POST /api/carousel  (admin)
const addCarouselImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Please select an image to upload');
  try {
    const item = await Carousel.create({ image: `/uploads/carousel/${req.file.filename}` });
    res.status(201).json(item);
  } catch (err) {
    removeFile(req.file.path);
    throw err;
  }
});

// DELETE /api/carousel/:id  (admin)
const deleteCarouselImage = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid id');
  const item = await Carousel.findById(req.params.id);
  if (!item) throw new HttpError(404, 'Carousel image not found');

  // basename() prevents any path traversal
  removeFile(path.join(UPLOAD_DIR, path.basename(item.image)));
  await item.deleteOne();
  res.json({ message: 'Carousel image deleted', id: item._id });
});

module.exports = { getCarousel, addCarouselImage, deleteCarouselImage };
