const router = require('express').Router();
const { getActiveQr, getMyPayments } = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

router.get('/qr', getActiveQr);
router.get('/my', protect, getMyPayments);

module.exports = router;
