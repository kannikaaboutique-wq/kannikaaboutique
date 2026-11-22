const router = require('express').Router();
const { getCategories, createCategory, updateCategory, deleteCategory } = require('../controllers/categoryController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');
const { uploadCategoryImage, verifyImages, uploadToCloudinary } = require('../middleware/uploadMiddleware');

router.get('/', getCategories);
router.post('/', protect, adminOnly, uploadCategoryImage, verifyImages, uploadToCloudinary('categories'), createCategory);
router.put('/:id', protect, adminOnly, uploadCategoryImage, verifyImages, uploadToCloudinary('categories'), updateCategory);
router.delete('/:id', protect, adminOnly, deleteCategory);

module.exports = router;
