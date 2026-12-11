const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect Routes Middleware: Verifies the JWT and attaches user to the request object
const protect = async (req, res, next) => {
  let token;

  // Check for Token in Authorization header (Format: Bearer <token>)
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Get token from header (split "Bearer <token>" and take the second index)
      token = req.headers.authorization.split(' ')[1];

      // Decode and verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Fetch user from DB using the decoded ID (exclude the password)
      req.user = await User.findById(decoded.id);

      if (!req.user) {
        return res.status(401).json({ success: false, message: 'User not found in system' });
      }

      next(); // Move to the next middleware or route handler
    } catch (error) {
      console.error('JWT Verification Error:', error.message);
      return res.status(401).json({ success: false, message: 'Not authorized, token invalid or expired' });
    }
  }

  // If no token is provided
  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
  }
};

// Role Authorization Middleware: Grants access only to specific user roles
const authorize = (...roles) => {
  return (req, res, next) => {
    // req.user is set by the 'protect' middleware
    if (!req.user) {
      return res.status(500).json({ success: false, message: 'Authorization middleware loaded before protect middleware' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role '${req.user.role}' is not authorized to access this route`,
      });
    }

    next(); // Access granted
  };
};

module.exports = { protect, authorize };
