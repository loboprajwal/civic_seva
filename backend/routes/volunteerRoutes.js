const express = require('express');
const router = express.Router();

const {
  submitVolunteerRequest,
  getPendingRequests,
  updateRequestStatus,
} = require('../controllers/volunteerController');

const { protect, authorize } = require('../middleware/authMiddleware');

// Citizen route to request volunteering
router.post('/request/:issueId', protect, authorize('CITIZEN'), submitVolunteerRequest);

// Admin routes to view and process requests
router.get('/requests', protect, authorize('ADMIN'), getPendingRequests);
router.put('/request/:id', protect, authorize('ADMIN'), updateRequestStatus);

module.exports = router;
