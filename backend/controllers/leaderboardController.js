const User = require('../models/User');
const Issue = require('../models/Issue');

// @desc    Get top citizens sorted by points (Leaderboard)
// @route   GET /api/leaderboard/citizens
// @access  Public
const getCitizenLeaderboard = async (req, res) => {
  try {
    const citizens = await User.find({ role: 'CITIZEN' })
      .select('username points')
      .sort({ points: -1 })
      .limit(10); // Return top 10 citizens

    res.status(200).json({ success: true, data: citizens });
  } catch (error) {
    console.error('Error fetching citizen leaderboard:', error.message);
    res.status(500).json({ success: false, message: 'Server Error fetching citizen leaderboard' });
  }
};

// @desc    Get top departments based on count of resolved issues
// @route   GET /api/leaderboard/departments
// @access  Public
const getDepartmentLeaderboard = async (req, res) => {
  try {
    // Aggregate issues by department (category) and count how many are RESOLVED
    const departments = await Issue.aggregate([
      { $match: { status: 'RESOLVED' } },
      {
        $group: {
          _id: '$category',
          resolvedCount: { $sum: 1 },
        },
      },
      {
        $project: {
          department: '$_id',
          resolvedCount: 1,
          _id: 0,
        },
      },
      { $sort: { resolvedCount: -1 } },
    ]);

    res.status(200).json({ success: true, data: departments });
  } catch (error) {
    console.error('Error fetching department leaderboard:', error.message);
    res.status(500).json({ success: false, message: 'Server Error fetching department leaderboard' });
  }
};

module.exports = {
  getCitizenLeaderboard,
  getDepartmentLeaderboard,
};
