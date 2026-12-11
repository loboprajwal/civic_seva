const express = require('express');
const router = express.Router();

const {
  getNotifications,
  markAsRead,
} = require('../controllers/notificationController');

const { protect } = require('../middleware/authMiddleware');

// Get all notifications for current user (Private)
router.get('/', protect, getNotifications);

// Mark specific notification as read (Private)
router.put('/:id/read', protect, markAsRead);

module.exports = router;
