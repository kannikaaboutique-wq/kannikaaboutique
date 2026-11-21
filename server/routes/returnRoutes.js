const router = require('express').Router();
const { getOptions, createReturn, getMyReturns, getMyReturnImage } = require('../controllers/returnController');
const { protect } = require('../middleware/authMiddleware');
const { uploadReturnImages, verifyImages } = require('../middleware/uploadMiddleware');

router.use(protect);
router.get('/options', getOptions);
router.get('/', getMyReturns);
router.post('/', uploadReturnImages, verifyImages, createReturn);
router.get('/:id/images/:filename', getMyReturnImage);

module.exports = router;
