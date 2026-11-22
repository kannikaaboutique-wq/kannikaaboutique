const router = require('express').Router();
const { createOrder, getMyOrders, getMyOrder, getPaymentScreenshot, resubmitPaymentProof } = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');
const { uploadPaymentProof, verifyImages, uploadToCloudinary } = require('../middleware/uploadMiddleware');

router.use(protect); // auth first, so anonymous requests never write files
router.post('/', uploadPaymentProof, verifyImages, uploadToCloudinary('payments', { privateAsset: true }), createOrder);
router.get('/', getMyOrders);
router.get('/:id', getMyOrder);
router.get('/:id/payment-screenshot', getPaymentScreenshot);
router.post('/:id/payment-proof', uploadPaymentProof, verifyImages, uploadToCloudinary('payments', { privateAsset: true }), resubmitPaymentProof);

module.exports = router;
