const crypto = require('node:crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendOtpEmail } = require('../utils/mailer');

const OTP_LIFETIME_MINUTES = Number(process.env.OTP_EXPIRES_MINUTES || 5);
const MAX_OTP_ATTEMPTS = 5;

// Create a secret hash so the OTP is not stored as plain text.
function createOtpHash(userId, otp) {
  return crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(`${userId}:${otp}`)
    .digest('hex');
}

// Remove the one-time code after it has expired or been used.
function clearOtp(user) {
  user.otpHash = undefined;
  user.otpExpiresAt = undefined;
  user.otpAttempts = 0;
}

// Create a new code, save it, and email it to the user.
async function issueOtp(user) {
  const otp = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
  user.otpHash = createOtpHash(user._id, otp);
  user.otpExpiresAt = new Date(Date.now() + OTP_LIFETIME_MINUTES * 60_000);
  user.otpAttempts = 0;
  await user.save();

  try {
    await sendOtpEmail(user.email, otp);
  } catch (error) {
    clearOtp(user);
    await user.save();
    throw error;
  }
}

// Compare OTP hashes without comparing the strings directly.
function compareOtpHash(stored, submitted) {
  const expected = Buffer.from(stored, 'hex');
  const actual = Buffer.from(submitted, 'hex');
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

// Create a JWT after the user has passed OTP verification.
function createToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' },
  );
}

// Register a customer and email a code before allowing login.
async function register(req, res) {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Name, email, and password must be text.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return res.status(400).json({ message: 'Provide a valid email address.' });
    }
    if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ message: 'Password must be at least 8 characters and no more than 72 bytes.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with that email already exists.' });
    }

    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
    });
    await user.save();
    await issueOtp(user);

    return res.status(202).json({ message: 'Verification code sent to your email.' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Check the password and email a new code before creating a session.
async function login(req, res) {
  try {
    const { email, password, role = 'customer' } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }
    if (!['customer', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role must be customer or admin.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || user.role !== role || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    await issueOtp(user);
    return res.status(202).json({ message: 'Verification code sent to your email.' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Verify the emailed code and return the final JWT.
async function verifyOtp(req, res) {
  try {
    const { email, otp } = req.body || {};
    if (typeof email !== 'string' || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: 'A valid email and 6-digit code are required.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
      '+otpHash +otpExpiresAt +otpAttempts',
    );
    if (!user || !user.otpHash || !user.otpExpiresAt) {
      return res.status(400).json({ message: 'The verification code is invalid or expired.' });
    }

    if (user.otpExpiresAt.getTime() <= Date.now()) {
      clearOtp(user);
      await user.save();
      return res.status(400).json({ message: 'The verification code is invalid or expired.' });
    }
    if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({ message: 'Too many attempts. Please log in to request a new code.' });
    }

    const submittedHash = createOtpHash(user._id, otp);
    if (!compareOtpHash(user.otpHash, submittedHash)) {
      user.otpAttempts += 1;
      await user.save();
      return res.status(400).json({ message: 'The verification code is invalid or expired.' });
    }

    clearOtp(user);
    user.isVerified = true;
    await user.save();

    return res.json({
      token: createToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

module.exports = { register, login, verifyOtp };
