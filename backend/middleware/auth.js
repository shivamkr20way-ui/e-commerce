const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Check the JWT and load the signed-in user before continuing.
async function authenticate(req, res, next) {
  try {
    const authorization = req.get('authorization');
    if (!authorization || !authorization.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication is required.' });
    }

    let payload;
    try {
      payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
    } catch (error) {
      return res.status(401).json({ message: 'The token is invalid or expired.' });
    }

    const user = await User.findById(payload.sub).select('_id role isVerified');
    if (!user || !user.isVerified) {
      return res.status(401).json({ message: 'The token is invalid or expired.' });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Allow only users with the requested role to continue.
function requireRole(role) {
  return function checkRole(req, res, next) {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ message: 'You do not have permission to do this.' });
    }
    return next();
  };
}

module.exports = { authenticate, requireRole };
