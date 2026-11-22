const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');
const { uploadQrImage, verifyImages, uploadToCloudinary } = require('../middleware/uploadMiddleware');
const orders = require('../controllers/adminOrderController');
const payments = require('../controllers/adminPaymentController');
const { updateDispatch } = require('../controllers/adminDispatchController');
const returns = require('../controllers/adminReturnController');
const { getQrSettings, updateQrSettings } = require('../controllers/qrSettingsController');

// Everything under /api/admin requires a logged-in admin (checked BEFORE any upload is written).
router.use(protect, adminOnly);

router.get('/orders/stats', orders.getStats);
router.get('/orders', orders.getOrders);
router.get('/orders/:id', orders.getOrder);
router.patch('/orders/:id/status', orders.updateStatus);
router.get('/orders/:id/payment-screenshot', orders.getScreenshot);

router.get('/payments', payments.getPayments);
router.post('/payments/:id/approve', payments.approvePayment);
router.post('/payments/:id/reject', payments.rejectPayment);
router.get('/payments/:id/screenshot', orders.getScreenshot);

router.patch('/dispatch/:id', updateDispatch);

router.get('/returns', returns.getReturns);
router.get('/returns/:id', returns.getReturn);
router.patch('/returns/:id', returns.updateReturn);
router.get('/returns/:id/images/:filename', returns.getImage);

router.get('/qr-settings', getQrSettings);
router.put('/qr-settings', uploadQrImage, verifyImages, uploadToCloudinary('qr'), updateQrSettings);

module.exports = router;
