const User = require('../models/User');
const Issue = require('../models/Issue');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');

// @desc    Register a new Department Officer
// @route   POST /api/admin/officers
// @access  Private (Admin Only)
const registerOfficer = async (req, res) => {
  try {
    const { username, email, password, department } = req.body;

    if (!username || !email || !password || !department) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    // Check if user exists
    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User with this email or username already exists' });
    }

    // Create Officer account
    const officer = await User.create({
      username,
      email,
      password,
      role: 'DEPT_OFFICER',
      department,
    });

    // Write Audit Log
    await AuditLog.create({
      performedBy: req.user._id,
      actionType: 'OFFICER_CREATED',
      details: `Registered department officer account: ${username} (${email}) for department ${department}`,
    });

    res.status(201).json({
      success: true,
      message: 'Department Officer registered successfully',
      data: {
        _id: officer._id,
        username: officer.username,
        email: officer.email,
        role: officer.role,
        department: officer.department,
      },
    });
  } catch (error) {
    console.error('Error registering officer:', error.message);
    res.status(500).json({ success: false, message: 'Server Error registering officer' });
  }
};

// @desc    Get all system audit logs
// @route   GET /api/admin/audit-logs
// @access  Private (Admin Only)
const getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find({})
      .populate('performedBy', 'username email')
      .populate('affectedIssue', 'title')
      .sort({ timestamp: -1 });

    res.status(200).json({ success: true, count: logs.length, data: logs });
  } catch (error) {
    console.error('Error fetching audit logs:', error.message);
    res.status(500).json({ success: false, message: 'Server Error fetching audit logs' });
  }
};

// @desc    Reassign issue category and/or severity
// @route   PUT /api/admin/issues/:id/reassign
// @access  Private (Admin Only)
const reassignIssue = async (req, res) => {
  try {
    const { category, severity, status } = req.body;
    const issueId = req.params.id;

    const issue = await Issue.findById(issueId);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    const oldCategory = issue.category;
    const oldSeverity = issue.severity;

    // Update issue details
    if (category) issue.category = category;
    if (severity) issue.severity = severity;
    if (status) issue.status = status;

    await issue.save();

    // Log the audit event
    let details = `Reassigned issue "${issue.title}" (${issueId}):`;
    if (category && oldCategory !== category) details += ` department ${oldCategory} -> ${category};`;
    if (severity && oldSeverity !== severity) details += ` severity ${oldSeverity} -> ${severity};`;

    await AuditLog.create({
      performedBy: req.user._id,
      actionType: 'ISSUE_REASSIGNED',
      affectedIssue: issue._id,
      details,
    });

    // Create Notification for the reporting Citizen
    await Notification.create({
      recipient: issue.citizen,
      sender: req.user._id,
      title: 'Issue Reassigned',
      message: `Your reported grievance "${issue.title}" has been reassigned to ${issue.category} department with ${issue.severity} severity.`,
      type: 'ISSUE_STATUS_UPDATE',
    });

    // Send notifications to original and new department officers
    if (category && oldCategory !== category) {
      const oldDeptOfficers = await User.find({ role: 'DEPT_OFFICER', department: oldCategory });
      const newDeptOfficers = await User.find({ role: 'DEPT_OFFICER', department: category });

      // Notify old department officers that the issue has been transferred away
      for (const officer of oldDeptOfficers) {
        await Notification.create({
          recipient: officer._id,
          sender: req.user._id,
          title: 'Issue Transferred Away',
          message: `Grievance "${issue.title}" has been transferred from your department to ${category}.`,
          type: 'ISSUE_STATUS_UPDATE',
        });
      }

      // Notify new department officers that a new issue has been assigned to them
      for (const officer of newDeptOfficers) {
        await Notification.create({
          recipient: officer._id,
          sender: req.user._id,
          title: 'New Issue Transferred In',
          message: `Grievance "${issue.title}" has been transferred to your department.`,
          type: 'ISSUE_STATUS_UPDATE',
        });
      }
    }

    res.status(200).json({ success: true, data: issue });
  } catch (error) {
    console.error('Error reassigning issue:', error.message);
    res.status(500).json({ success: false, message: 'Server Error reassigning issue' });
  }
};

// @desc    Get dashboard analytics stats
// @route   GET /api/admin/analytics/stats
// @access  Private (Admin Only)
const getAnalyticsStats = async (req, res) => {
  try {
    // Basic status counts
    const pending = await Issue.countDocuments({ status: 'OPEN' });
    const inProgress = await Issue.countDocuments({ status: { $in: ['ASSIGNED', 'IN_PROGRESS'] } });
    const pendingApproval = await Issue.countDocuments({ status: 'PENDING_APPROVAL' });
    const resolved = await Issue.countDocuments({ status: 'RESOLVED' });
    const critical = await Issue.countDocuments({ severity: 'Critical', status: { $ne: 'RESOLVED' } });
    const total = await Issue.countDocuments({});

    // Backlog density by department category (group by category where status is not RESOLVED)
    const categoryBacklog = await Issue.aggregate([
      { $match: { status: { $ne: 'RESOLVED' } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const formattedBacklog = categoryBacklog.map((item) => ({
      category: item._id,
      count: item.count,
    }));

    // Status breakdown for Pie chart
    const statusBreakdown = [
      { name: 'Open / New', value: pending },
      { name: 'In Progress', value: inProgress },
      { name: 'Pending Approval', value: pendingApproval },
      { name: 'Resolved', value: resolved },
    ];

    // Get top volunteers on leaderboard (role CITIZEN, sorted by points desc, limit 5)
    const topVolunteers = await User.find({ role: 'CITIZEN' })
      .select('username points')
      .sort({ points: -1 })
      .limit(5);

    // Get geographic concentration (count issues by address or general ward clusters if any, but since we have coordinates, let's group by general address/district)
    const addressClusters = await Issue.aggregate([
      { $match: { status: { $ne: 'RESOLVED' } } },
      { $group: { _id: '$address', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    const formattedGeographic = addressClusters.map(item => ({
      address: item._id || 'Unknown',
      count: item.count,
    }));

    res.status(200).json({
      success: true,
      data: {
        summary: {
          pending,
          inProgress,
          pendingApproval,
          resolved,
          critical,
          total,
        },
        categoryBacklog: formattedBacklog,
        statusBreakdown,
        topVolunteers,
        geographicClusters: formattedGeographic,
      },
    });
  } catch (error) {
    console.error('Error fetching analytics stats:', error.message);
    res.status(500).json({ success: false, message: 'Server Error fetching analytics stats' });
  }
};

module.exports = {
  registerOfficer,
  getAuditLogs,
  reassignIssue,
  getAnalyticsStats,
};
