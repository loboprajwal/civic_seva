const express = require('express');
const router = express.Router();

const {
  registerUser,
  loginUser,
  getMe,
} = require('../controllers/authController');

const { protect, authorize } = require('../middleware/authMiddleware');

// Public Routes
router.post('/register', registerUser);
router.post('/login', loginUser);

// Protected Routes (Required verified JWT)
router.get('/me', protect, getMe);

// Authorized Route Example (Requires verified JWT AND role 'ADMIN')
router.get(
  '/admin-only',
  protect,
  authorize('ADMIN'),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: `Welcome, admin ${req.user.username}! You are authorized to see this.`,
    });
  }
);

module.exports = router;
