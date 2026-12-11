const express = require('express');
const router = express.Router();

const {
  registerOfficer,
  getAuditLogs,
  reassignIssue,
  getAnalyticsStats,
} = require('../controllers/adminController');

const { protect, authorize } = require('../middleware/authMiddleware');

// Secure all admin routes with protect & authorize('ADMIN')
router.use(protect);
router.use(authorize('ADMIN'));

router.post('/officers', registerOfficer);
router.get('/audit-logs', getAuditLogs);
router.put('/issues/:id/reassign', reassignIssue);
router.get('/analytics/stats', getAnalyticsStats);

module.exports = router;
