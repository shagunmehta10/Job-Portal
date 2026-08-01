// routes/adminRoutes.js
// A hidden panel (protected + role-locked to 'admin') showing platform-wide
// numbers: users, jobs, and applications, plus a simple weekly trend so the
// dashboard has something chart-worthy to show.

const express = require('express');
const User = require('../models/User');
const Job = require('../models/job');
const Application = require('../models/Application');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));

// @route   GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalCandidates,
      totalEmployers,
      totalJobs,
      activeJobs,
      totalApplications,
      jobsThisWeek,
      applicationsByStatus,
      jobsPerDayLast7,
    ] = await Promise.all([
      User.countDocuments({ role: 'candidate' }),
      User.countDocuments({ role: 'employer' }),
      Job.countDocuments(),
      Job.countDocuments({ isActive: true }),
      Application.countDocuments(),
      Job.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
      Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Job.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.json({
      totals: {
        candidates: totalCandidates,
        employers: totalEmployers,
        jobs: totalJobs,
        activeJobs,
        applications: totalApplications,
        jobsThisWeek,
      },
      applicationsByStatus: applicationsByStatus.reduce(
        (acc, row) => ({ ...acc, [row._id]: row.count }),
        {}
      ),
      jobsPerDayLast7,
    });
  } catch (err) {
    res.status(500).json({ message: 'Could not load stats', error: err.message });
  }
});

// @route   GET /api/admin/users  (list + basic filter, for a "manage users" table)
router.get('/users', async (req, res) => {
  try {
    const { role } = req.query;
    const filter = role ? { role } : {};
    const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch users', error: err.message });
  }
});

module.exports = router;
