const express = require('express');
const router = express.Router();

const {
  createIssue,
  getAllIssues,
  getIssueById,
  updateIssue,
  deleteIssue,
  getDashboardStats,
  analyzeGrievance,
  getOfficerIssues,
  resolveIssue,
  approveResolution,
  voteIssue,
} = require('../controllers/issueController');

const { protect, authorize } = require('../middleware/authMiddleware');

// Dashboard statistics
router.get('/stats', protect, getDashboardStats);

// AI classification routing
router.post('/analyze', protect, analyzeGrievance);

// Officer specific routes
router.get('/dept', protect, authorize('DEPT_OFFICER'), getOfficerIssues);
router.put('/:id/resolve', protect, resolveIssue);

// Citizen validation approval & voting
router.put('/:id/approve', protect, authorize('CITIZEN'), approveResolution);
router.put('/:id/vote', protect, voteIssue);

// Base endpoints: Create (Protected) and Read All (Public)
router.route('/')
  .post(protect, createIssue)
  .get(getAllIssues);

// Individual ID endpoints: Read Detail (Public), Update (Protected), and Delete (Admin Only)
router.route('/:id')
  .get(getIssueById)
  .put(protect, updateIssue)
  .delete(protect, authorize('ADMIN'), deleteIssue);

module.exports = router;
