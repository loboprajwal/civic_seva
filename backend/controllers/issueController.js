const Issue = require('../models/Issue');
const User = require('../models/User');
const Notification = require('../models/Notification');

// @desc    Create a new issue
// @route   POST /api/issues
// @access  Private (Citizen)
const createIssue = async (req, res) => {
  try {
    const { title, description, category, severity, address, latitude, longitude, photo } = req.body;

    // 1. Validation
    if (!title || !description || !address || !latitude || !longitude) {
      return res.status(400).json({ success: false, message: 'Please provide title, description, address, and coordinates' });
    }

    // 2. Calculate community deadline based on severity
    // High = 6h, Medium = 24h, Low = 72h
    let deadlineHours = 24; // Default medium
    if (severity === 'High') deadlineHours = 6;
    if (severity === 'Low') deadlineHours = 72;

    const communityDeadline = new Date(Date.now() + deadlineHours * 60 * 60 * 1000);

    // 3. Save Issue (Note: coordinates in GeoJSON format must be [longitude, latitude])
    const issue = await Issue.create({
      citizen: req.user._id, // Attached by protect middleware
      title,
      description,
      category: category || 'HYGIENE',
      severity: severity || 'Medium',
      address,
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)],
      },
      photo: photo || '', // Cloudinary URL can be sent from client
      communityDeadline,
    });

    // 4. Award points to citizen for reporting (+5 pts)
    await User.findByIdAndUpdate(req.user._id, { $inc: { points: 5 } });

    res.status(201).json({ success: true, data: issue });
  } catch (error) {
    console.error('Error creating issue:', error.message);
    res.status(500).json({ success: false, message: 'Server Error creating issue' });
  }
};

// @desc    Get all issues with filters (proximity, status, category)
// @route   GET /api/issues
// @access  Public
const getAllIssues = async (req, res) => {
  try {
    const { status, category, severity, lat, lng, distance = 5000 } = req.query;
    let query = {};

    // Apply basic filters
    if (status) query.status = status;
    if (category) query.category = category;
    if (severity) query.severity = severity;

    // Apply Geospatial Proximity filter if lat & lng are passed (distance in meters)
    if (lat && lng) {
      query['location.coordinates'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: parseInt(distance),
        },
      };
    }

    // Fetch and populate citizen and assignedUser references (excluding passwords)
    const issues = await Issue.find(query)
      .populate('citizen', 'username points')
      .populate('assignedUser', 'username role')
      .sort({ createdAt: -1 }); // Newest first

    res.status(200).json({ success: true, count: issues.length, data: issues });
  } catch (error) {
    console.error('Error fetching issues:', error.message);
    res.status(500).json({ success: false, message: 'Server Error fetching issues' });
  }
};

// @desc    Get details of a single issue
// @route   GET /api/issues/:id
// @access  Public
const getIssueById = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id)
      .populate('citizen', 'username points')
      .populate('assignedUser', 'username role')
      .populate('resolvedBy', 'username');

    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    res.status(200).json({ success: true, data: issue });
  } catch (error) {
    console.error('Error fetching issue:', error.message);
    res.status(500).json({ success: false, message: 'Server Error fetching issue' });
  }
};

// @desc    Update an issue (status, assignment, or resolution)
// @route   PUT /api/issues/:id
// @access  Private
const updateIssue = async (req, res) => {
  try {
    let issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    const { status, assignedUser, resolutionProof, resolutionDescription } = req.body;

    // Build update object
    const updateData = {};
    if (status) updateData.status = status;
    if (assignedUser) {
      updateData.assignedUser = assignedUser;
      updateData.assignedAt = Date.now();
    }
    if (resolutionProof) updateData.resolutionProof = resolutionProof;
    if (resolutionDescription) updateData.resolutionDescription = resolutionDescription;

    // Handle transitions to RESOLVED status
    if (status === 'RESOLVED') {
      updateData.resolvedBy = req.user._id;
      updateData.resolvedAt = Date.now();

      // Award solving points to user (+10 pts default)
      await User.findByIdAndUpdate(req.user._id, { $inc: { points: 10 } });
    }

    // Update in database
    issue = await Issue.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, data: issue });
  } catch (error) {
    console.error('Error updating issue:', error.message);
    res.status(500).json({ success: false, message: 'Server Error updating issue' });
  }
};

// @desc    Delete an issue
// @route   DELETE /api/issues/:id
// @access  Private (Admins Only)
const deleteIssue = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    await issue.deleteOne();

    res.status(200).json({ success: true, message: 'Issue deleted successfully' });
  } catch (error) {
    console.error('Error deleting issue:', error.message);
    res.status(500).json({ success: false, message: 'Server Error deleting issue' });
  }
};

const { analyzeGrievanceText } = require('../utils/aiHelper');

// @desc    Get dashboard statistics for current user
// @route   GET /api/issues/stats
// @access  Private
const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const reportedCount = await Issue.countDocuments({ citizen: userId });
    const activeTasksCount = await Issue.countDocuments({ assignedUser: userId, status: 'ASSIGNED' });
    const totalOpenGrievances = await Issue.countDocuments({ status: 'OPEN' });
    const totalResolvedGrievances = await Issue.countDocuments({ status: 'RESOLVED' });

    const categoryBreakdown = await Issue.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    const formattedBreakdown = categoryBreakdown.map((item) => ({
      category: item._id,
      count: item.count,
    }));

    res.status(200).json({
      success: true,
      stats: {
        userStats: {
          points: req.user.points || 0,
          reportedCount,
          activeTasksCount,
        },
        globalStats: {
          totalOpenGrievances,
          totalResolvedGrievances,
        },
        categoryBreakdown: formattedBreakdown,
      },
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error.message);
    res.status(500).json({ success: false, message: 'Server Error retrieving statistics' });
  }
};

// @desc    Analyze raw description text using Gemini AI
// @route   POST /api/issues/analyze
// @access  Private
const analyzeGrievance = async (req, res) => {
  try {
    const { rawText } = req.body;
    if (!rawText) {
      return res.status(400).json({ success: false, message: 'Please provide rawText description for analysis' });
    }

    const aiResult = await analyzeGrievanceText(rawText);
    res.status(200).json({ success: true, data: aiResult });
  } catch (error) {
    console.error('Error in analyzeGrievance controller:', error.message);
    res.status(500).json({ success: false, message: 'Server Error analyzing issue' });
  }
};

// @desc    Get issues belonging to the officer's department
// @route   GET /api/issues/dept
// @access  Private (Officer Only)
const getOfficerIssues = async (req, res) => {
  try {
    const department = req.user.department;
    if (!department || department === 'NONE') {
      return res.status(400).json({ success: false, message: 'Officer has no assigned department' });
    }
    
    const { status, severity } = req.query;
    const query = { category: department }; // Category directly maps to department
    if (status) query.status = status;
    if (severity) query.severity = severity;

    const issues = await Issue.find(query)
      .populate('citizen', 'username points')
      .populate('assignedUser', 'username role')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: issues.length, data: issues });
  } catch (error) {
    console.error('Error fetching officer issues:', error.message);
    res.status(500).json({ success: false, message: 'Server Error fetching officer issues' });
  }
};

// @desc    Department Officer submits resolution
// @route   PUT /api/issues/:id/resolve
// @access  Private (Officer Only)
const resolveIssue = async (req, res) => {
  try {
    const { resolutionDescription, resolutionNotes, resolutionProof } = req.body;
    if (!resolutionDescription) {
      return res.status(400).json({ success: false, message: 'Please provide resolution description' });
    }

    let issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    // Check authorization: must be either DEPT_OFFICER or the assigned citizen volunteer
    const isDeptOfficer = req.user.role === 'DEPT_OFFICER';
    const isAssignedVolunteer = req.user.role === 'CITIZEN' && issue.assignedUser && issue.assignedUser.toString() === req.user._id.toString();

    if (!isDeptOfficer && !isAssignedVolunteer) {
      return res.status(403).json({ success: false, message: 'Not authorized to submit resolution for this grievance' });
    }

    // Update issue status to PENDING_APPROVAL and attach resolution details
    issue.status = 'PENDING_APPROVAL';
    issue.resolutionDescription = resolutionDescription;
    issue.resolutionNotes = resolutionNotes || '';
    issue.resolutionProof = resolutionProof || ''; // Base64 string
    issue.resolvedBy = req.user._id;

    await issue.save();

    // Create a notification for the reporting citizen
    await Notification.create({
      recipient: issue.citizen,
      sender: req.user._id,
      title: 'Resolution Pending Approval',
      message: `${isDeptOfficer ? 'Officer' : 'Volunteer'} ${req.user.username} has resolved your report "${issue.title}". Please review and approve it.`,
      type: 'ISSUE_STATUS_UPDATE',
    });

    res.status(200).json({ success: true, data: issue });
  } catch (error) {
    console.error('Error resolving issue:', error.message);
    res.status(500).json({ success: false, message: 'Server Error resolving issue' });
  }
};

// @desc    Citizen approves resolution and closes issue
// @route   PUT /api/issues/:id/approve
// @access  Private (Citizen Only)
const approveResolution = async (req, res) => {
  try {
    let issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    // Verify that the citizen approving it is the original reporter
    if (issue.citizen.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the citizen who reported this issue can approve its resolution' });
    }

    issue.status = 'RESOLVED';
    issue.resolvedAt = Date.now();
    await issue.save();

    // Award citizen points for validation (+10 pts)
    await User.findByIdAndUpdate(req.user._id, { $inc: { points: 10 } });

    // If there was a volunteer assigned, award volunteer points too!
    if (issue.assignedUser) {
      await User.findByIdAndUpdate(issue.assignedUser, { $inc: { points: 20 } }); // Volunteers get +20 pts for completing resolution!
    }

    // Notify officer
    if (issue.resolvedBy) {
      await Notification.create({
        recipient: issue.resolvedBy,
        sender: req.user._id,
        title: 'Resolution Approved!',
        message: `Citizen ${req.user.username} approved your resolution for "${issue.title}".`,
        type: 'ISSUE_STATUS_UPDATE',
      });
    }

    res.status(200).json({ success: true, data: issue });
  } catch (error) {
    console.error('Error approving resolution:', error.message);
    res.status(500).json({ success: false, message: 'Server Error approving resolution' });
  }
};

// @desc    Toggle upvote or downvote on an issue
// @route   PUT /api/issues/:id/vote
// @access  Private
const voteIssue = async (req, res) => {
  try {
    const { voteType } = req.body;
    if (!['up', 'down'].includes(voteType)) {
      return res.status(400).json({ success: false, message: 'voteType must be up or down' });
    }

    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    const userId = req.user._id.toString();
    const hasUpvoted = issue.upvotes.some((id) => id.toString() === userId);
    const hasDownvoted = issue.downvotes.some((id) => id.toString() === userId);

    issue.upvotes = issue.upvotes.filter((id) => id.toString() !== userId);
    issue.downvotes = issue.downvotes.filter((id) => id.toString() !== userId);

    if (voteType === 'up' && !hasUpvoted) {
      issue.upvotes.push(req.user._id);
    } else if (voteType === 'down' && !hasDownvoted) {
      issue.downvotes.push(req.user._id);
    }

    await issue.save();

    res.status(200).json({
      success: true,
      data: {
        _id: issue._id,
        upvotes: issue.upvotes,
        downvotes: issue.downvotes,
      },
    });
  } catch (error) {
    console.error('Error voting on issue:', error.message);
    res.status(500).json({ success: false, message: 'Server Error recording vote' });
  }
};

module.exports = {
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
};
