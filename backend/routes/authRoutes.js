const express = require('express');
const rateLimit = require('express-rate-limit');
const { register, login, verifyOtp } = require('../controllers/authController');

const router = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

// Register a customer and send their first verification code.
router.post('/register', authLimiter, register);
// Check a password and send a login verification code.
router.post('/login', authLimiter, login);
// Verify the code and return a JWT.
router.post('/verify-otp', authLimiter, verifyOtp);

module.exports = router;
