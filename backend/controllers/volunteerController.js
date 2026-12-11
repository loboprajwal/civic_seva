const VolunteerRequest = require('../models/VolunteerRequest');
const Issue = require('../models/Issue');
const Notification = require('../models/Notification');
const User = require('../models/User');

// @desc    Citizen requests to volunteer for an issue
// @route   POST /api/volunteer/request/:issueId
// @access  Private (Citizen Only)
const submitVolunteerRequest = async (req, res) => {
  try {
    const issueId = req.params.issueId;

    // 1. Verify issue exists
    const issue = await Issue.findById(issueId);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    if (issue.status !== 'OPEN') {
      return res.status(400).json({ success: false, message: 'Can only volunteer for OPEN issues' });
    }

    // 2. Check for existing request
    const existing = await VolunteerRequest.findOne({
      issue: issueId,
      citizen: req.user._id,
      status: { $in: ['PENDING', 'APPROVED'] }
    });

    if (existing) {
      return res.status(400).json({ success: false, message: 'You have already volunteered or been approved for this issue' });
    }

    // 3. Create Request
    const request = await VolunteerRequest.create({
      issue: issueId,
      citizen: req.user._id,
    });

    // 4. Create Notification for ADMINS
    const admins = await User.find({ role: 'ADMIN' });
    for (const admin of admins) {
      await Notification.create({
        recipient: admin._id,
        sender: req.user._id,
        title: 'New Volunteer Request',
        message: `Citizen ${req.user.username} has requested to volunteer for "${issue.title}".`,
        type: 'VOLUNTEER_REQUEST',
      });
    }

    res.status(201).json({ success: true, data: request });
  } catch (error) {
    console.error('Error submitting volunteer request:', error.message);
    res.status(500).json({ success: false, message: 'Server Error submitting volunteer request' });
  }
};

// @desc    Admin lists pending volunteer requests
// @route   GET /api/volunteer/requests
// @access  Private (Admin Only)
const getPendingRequests = async (req, res) => {
  try {
    const requests = await VolunteerRequest.find({ status: 'PENDING' })
      .populate({
        path: 'issue',
        select: 'title category severity status address'
      })
      .populate('citizen', 'username points')
      .sort({ requestedAt: -1 });

    res.status(200).json({ success: true, count: requests.length, data: requests });
  } catch (error) {
    console.error('Error fetching volunteer requests:', error.message);
    res.status(500).json({ success: false, message: 'Server Error fetching volunteer requests' });
  }
};

// @desc    Admin approves or rejects volunteer request
// @route   PUT /api/volunteer/request/:id
// @access  Private (Admin Only)
const updateRequestStatus = async (req, res) => {
  try {
    const { status, deadlineHours } = req.body; // status: 'APPROVED' or 'REJECTED'
    if (!status || !['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Please provide valid status (APPROVED or REJECTED)' });
    }

    const request = await VolunteerRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Volunteer request not found' });
    }

    if (request.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: 'Request has already been processed' });
    }

    request.status = status;
    if (status === 'APPROVED') {
      request.approvedAt = Date.now();
      
      // Calculate volunteer deadline (default 24 hours if not provided)
      const hours = deadlineHours || 24;
      request.deadline = new Date(Date.now() + hours * 60 * 60 * 1000);

      // Update the issue to ASSIGNED and assign to user
      const issue = await Issue.findById(request.issue);
      if (issue) {
        issue.status = 'ASSIGNED';
        issue.assignedUser = request.citizen;
        issue.communityDeadline = request.deadline;
        await issue.save();

        // Notify Citizen
        await Notification.create({
          recipient: request.citizen,
          sender: req.user._id,
          title: 'Volunteer Request Approved!',
          message: `Your request to volunteer for "${issue.title}" has been approved! Completion deadline: ${request.deadline.toLocaleString()}.`,
          type: 'VOLUNTEER_APPROVED',
        });
      }
    } else {
      // Notify Citizen of Rejection
      const issue = await Issue.findById(request.issue);
      if (issue) {
        await Notification.create({
          recipient: request.citizen,
          sender: req.user._id,
          title: 'Volunteer Request Rejected',
          message: `Your request to volunteer for "${issue.title}" was not approved.`,
          type: 'VOLUNTEER_REJECTED',
        });
      }
    }

    await request.save();
    res.status(200).json({ success: true, data: request });
  } catch (error) {
    console.error('Error updating volunteer request:', error.message);
    res.status(500).json({ success: false, message: 'Server Error updating volunteer request' });
  }
};

module.exports = {
  submitVolunteerRequest,
  getPendingRequests,
  updateRequestStatus,
};
