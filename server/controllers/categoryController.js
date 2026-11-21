const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { removeUploads } = require('../utils/files');

const imagePath = (file) => (file ? `/uploads/categories/${file.filename}` : undefined);

// GET /api/categories (public) – includes productCount
const getCategories = asyncHandler(async (req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json(categories.map((c) => ({ ...c, productCount: map.get(String(c._id)) || 0 })));
});

// POST /api/categories (admin)
const createCategory = asyncHandler(async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) throw new HttpError(400, 'Category name is required');
    const category = await Category.create({
      name,
      description: String(req.body.description || '').trim(),
      image: imagePath(req.file) || '',
    });
    res.status(201).json(category);
  } catch (err) {
    removeUploads([imagePath(req.file)]);
    throw err;
  }
});

// PUT /api/categories/:id (admin)
const updateCategory = asyncHandler(async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid id');
    const category = await Category.findById(req.params.id);
    if (!category) throw new HttpError(404, 'Category not found');

    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) throw new HttpError(400, 'Category name is required');
      category.name = name;
    }
    if (req.body.description !== undefined) category.description = String(req.body.description).trim();

    const oldImage = category.image;
    if (req.file) category.image = imagePath(req.file);
    await category.save();
    if (req.file && oldImage) removeUploads([oldImage]);
    res.json(category);
  } catch (err) {
    removeUploads([imagePath(req.file)]);
    throw err;
  }
});

// DELETE /api/categories/:id (admin) – blocked while products still use it
const deleteCategory = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid id');
  const category = await Category.findById(req.params.id);
  if (!category) throw new HttpError(404, 'Category not found');

  const used = await Product.countDocuments({ category: category._id });
  if (used > 0) throw new HttpError(409, `Cannot delete: ${used} product(s) use this category. Move or delete them first.`);

  removeUploads([category.image]);
  await category.deleteOne();
  res.json({ message: 'Category deleted', id: category._id });
});

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
