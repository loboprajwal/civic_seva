const express = require('express');
const router = express.Router();

const {
  getCitizenLeaderboard,
  getDepartmentLeaderboard,
} = require('../controllers/leaderboardController');

// Leaderboard routes (Publicly accessible)
router.get('/citizens', getCitizenLeaderboard);
router.get('/departments', getDepartmentLeaderboard);

module.exports = router;
