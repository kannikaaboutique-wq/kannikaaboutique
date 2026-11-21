const router = require('express').Router();
const { getProfile, updateProfile, changePassword } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const rateLimit = require('../utils/rateLimit');

router.use(protect);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.put('/change-password', rateLimit({ max: 10, message: 'Too many password attempts, try again later' }), changePassword);

module.exports = router;
