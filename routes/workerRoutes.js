// routes/workerRoutes.js
// Endpoints for viewing and updating job seeker profiles.

const express = require('express');
const Worker = require('../models/worker');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/workers/profile  (protected — the logged-in worker's own profile)
router.get('/profile', protect, async (req, res) => {
  try {
    const worker = await Worker.findById(req.user.id).populate('appliedJobs');
    if (!worker) return res.status(404).json({ message: 'Profile not found' });
    res.json(worker);
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch profile', error: err.message });
  }
});

// @route   PUT /api/workers/profile  (protected — update skills, experience, contact info)
router.put('/profile', protect, async (req, res) => {
  try {
    const { skills, experience, contact, resumeUrl } = req.body;
    const worker = await Worker.findByIdAndUpdate(
      req.user.id,
      { skills, experience, contact, resumeUrl },
      { new: true, runValidators: true }
    );
    if (!worker) return res.status(404).json({ message: 'Profile not found' });
    res.json(worker);
  } catch (err) {
    res.status(400).json({ message: 'Could not update profile', error: err.message });
  }
});

// @route   POST /api/workers/apply/:jobId  (protected — apply to a job)
router.post('/apply/:jobId', protect, async (req, res) => {
  try {
    const worker = await Worker.findById(req.user.id);
    if (!worker) return res.status(404).json({ message: 'Profile not found' });

    if (worker.appliedJobs.includes(req.params.jobId)) {
      return res.status(409).json({ message: 'You already applied to this job' });
    }

    worker.appliedJobs.push(req.params.jobId);
    await worker.save();
    res.json({ message: 'Application submitted', appliedJobs: worker.appliedJobs });
  } catch (err) {
    res.status(500).json({ message: 'Could not submit application', error: err.message });
  }
});

module.exports = router;
