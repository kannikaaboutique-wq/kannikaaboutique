const router = require('express').Router();
const { getPublic, getAdmin, update } = require('../controllers/exclusiveController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');
const { uploadExclusiveImage, verifyImages } = require('../middleware/uploadMiddleware');

router.get('/', getPublic);
router.get('/admin', protect, adminOnly, getAdmin);
router.put('/', protect, adminOnly, uploadExclusiveImage, verifyImages, update);

module.exports = router;
