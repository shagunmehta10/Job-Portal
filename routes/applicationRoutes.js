// routes/applicationRoutes.js
// Ties candidates and jobs together: applying, tracking status (candidate
// side), and the Applicant Tracking System / status updates (employer side).

const express = require('express');
const Application = require('../models/Application');
const Job = require('../models/job');
const { protect, authorize } = require('../middleware/auth');
const sendEmail = require('../utils/sendEmail');

const router = express.Router();

// @route   POST /api/applications/:jobId  (protected — candidates only)
router.post('/:jobId', protect, authorize('candidate'), async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job || !job.isActive) {
      return res.status(404).json({ message: 'Job not found or no longer active' });
    }

    const application = await Application.create({
      job: job._id,
      candidate: req.user.id,
      coverNote: req.body.coverNote || '',
      statusHistory: [{ status: 'Applied' }],
    });

    res.status(201).json(application);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'You already applied to this job' });
    }
    res.status(400).json({ message: 'Could not submit application', error: err.message });
  }
});

// @route   GET /api/applications/mine  (protected — candidate's application dashboard)
router.get('/mine', protect, authorize('candidate'), async (req, res) => {
  try {
    const applications = await Application.find({ candidate: req.user.id })
      .populate('job', 'title companyName location jobType')
      .sort({ createdAt: -1 });
    res.json(applications);
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch applications', error: err.message });
  }
});

// @route   GET /api/applications/job/:jobId  (protected — employer's ATS view for one job)
router.get('/job/:jobId', protect, authorize('employer'), async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.postedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only view applicants for your own jobs' });
    }

    const applications = await Application.find({ job: job._id })
      .populate('candidate', 'name email candidateProfile')
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch applicants', error: err.message });
  }
});

// @route   PATCH /api/applications/:id/status  (protected — employer updates a candidate's status)
// body: { status: 'Under Review' | 'Interviewing' | 'Rejected' | 'Hired' | 'Applied' }
// Emails the candidate automatically so they see the change without refreshing.
router.patch('/:id/status', protect, authorize('employer'), async (req, res) => {
  try {
    const { status } = req.body;
    if (!Application.STATUSES.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${Application.STATUSES.join(', ')}` });
    }

    const application = await Application.findById(req.params.id)
      .populate('job', 'title postedBy companyName')
      .populate('candidate', 'name email');

    if (!application) return res.status(404).json({ message: 'Application not found' });
    if (application.job.postedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only update applicants for your own jobs' });
    }

    application.status = status;
    application.statusHistory.push({ status });
    await application.save();

    // "Interview-winning upgrade": email notification (section 4). Fire and
    // forget — a slow/broken mail server shouldn't fail the API request.
    sendEmail({
      to: application.candidate.email,
      subject: `Update on your application to ${application.job.companyName}`,
      html: `
        <p>Hi ${application.candidate.name},</p>
        <p>Your application for <strong>${application.job.title}</strong> at
        <strong>${application.job.companyName}</strong> has been updated to:</p>
        <p style="font-size:1.1em"><strong>${status}</strong></p>
      `,
    }).catch((err) => console.error('Status-change email failed:', err.message));

    res.json(application);
  } catch (err) {
    res.status(500).json({ message: 'Could not update status', error: err.message });
  }
});

module.exports = router;
