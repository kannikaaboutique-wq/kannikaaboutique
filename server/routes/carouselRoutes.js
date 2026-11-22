const router = require('express').Router();
const { getCarousel, addCarouselImage, deleteCarouselImage } = require('../controllers/carouselController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');
const { uploadCarouselImage, verifyImages, uploadToCloudinary } = require('../middleware/uploadMiddleware');

router.get('/', getCarousel);
// Auth + admin check run BEFORE multer, so unauthorised requests never write files.
router.post('/', protect, adminOnly, uploadCarouselImage, verifyImages, uploadToCloudinary('carousel'), addCarouselImage);
router.delete('/:id', protect, adminOnly, deleteCarouselImage);

module.exports = router;
