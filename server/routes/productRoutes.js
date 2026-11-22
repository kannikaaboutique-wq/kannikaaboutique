const router = require('express').Router();
const { getProducts, getProduct, createProduct, updateProduct, deleteProduct } = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');
const { uploadProductImages, verifyImages, uploadToCloudinary } = require('../middleware/uploadMiddleware');

router.get('/', getProducts);
router.get('/:id', getProduct);
router.post('/', protect, adminOnly, uploadProductImages, verifyImages, uploadToCloudinary('products'), createProduct);
router.put('/:id', protect, adminOnly, uploadProductImages, verifyImages, uploadToCloudinary('products'), updateProduct);
router.delete('/:id', protect, adminOnly, deleteProduct);

module.exports = router;
