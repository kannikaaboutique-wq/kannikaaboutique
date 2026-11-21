const router = require('express').Router();
const { register, login, adminLogin, me, logout } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const rateLimit = require('../utils/rateLimit');

// Slows down password guessing / mass sign-ups (per IP + email).
const limiter = rateLimit({ max: 20 });

router.post('/register', limiter, register);
router.post('/login', limiter, login);
router.post('/admin-login', limiter, adminLogin);
router.get('/me', protect, me);
router.post('/logout', protect, logout);

module.exports = router;
