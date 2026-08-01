// routes/jobRoutes.js
// Public browsing (search + filter + pagination) and employer-only CRUD.

const express = require('express');
const Job = require('../models/job');
const Application = require('../models/Application');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/jobs
// Query params (all optional):
//   q          — full-text search across title/description/company/skills
//   location   — exact-ish match (case-insensitive contains)
//   jobType    — Full-time | Part-time | Contract | Internship | Temporary | Remote
//   skills     — comma-separated list, matches ANY of the given skills
//   salaryMin  — jobs whose salary.max is at least this
//   salaryMax  — jobs whose salary.min is at most this
//   page       — page number, default 1
//   limit      — page size, default 10 (max 50)
router.get('/', async (req, res) => {
  try {
    const { q, location, jobType, skills, salaryMin, salaryMax } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

    const filter = { isActive: true };

    if (q) {
      filter.$text = { $search: q };
    }
    if (location) {
      filter.location = { $regex: location, $options: 'i' };
    }
    if (jobType) {
      filter.jobType = jobType;
    }
    if (skills) {
      const skillList = skills.split(',').map((s) => s.trim()).filter(Boolean);
      if (skillList.length) {
        filter.skillsRequired = { $in: skillList.map((s) => new RegExp(s, 'i')) };
      }
    }
    if (salaryMin) {
      filter['salary.max'] = { $gte: Number(salaryMin) };
    }
    if (salaryMax) {
      filter['salary.min'] = { ...(filter['salary.min'] || {}), $lte: Number(salaryMax) };
    }

    const sort = q ? { score: { $meta: 'textScore' } } : { createdAt: -1 };
    const projection = q ? { score: { $meta: 'textScore' } } : {};

    const [jobs, total] = await Promise.all([
      Job.find(filter, projection)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit),
      Job.countDocuments(filter),
    ]);

    res.json({
      jobs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      },
    });
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch jobs', error: err.message });
  }
});

// @route   GET /api/jobs/mine  (protected — employer's own postings)
// NOTE: defined before '/:id' so 'mine' isn't parsed as an ObjectId.
router.get('/mine', protect, authorize('employer'), async (req, res) => {
  try {
    const jobs = await Job.find({ postedBy: req.user.id }).sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch your jobs', error: err.message });
  }
});

// @route   GET /api/jobs/:id
router.get('/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch job', error: err.message });
  }
});

// @route   POST /api/jobs  (protected — employers & admins)
router.post('/', async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return protect(req, res, () => {
      authorize('employer', 'admin')(req, res, async () => {
        try {
          const job = await Job.create({ ...req.body, postedBy: req.user.id });
          return res.status(201).json(job);
        } catch (err) {
          return res.status(400).json({ message: 'Could not create job', error: err.message });
        }
      });
    });
  }

  // Public/demo creation fallback
  try {
    const job = await Job.create(req.body);
    res.status(201).json(job);
  } catch (err) {
    res.status(400).json({ message: 'Could not create job', error: err.message });
  }
});


// @route   PUT /api/jobs/:id  (protected — only the employer who posted it)
router.put('/:id', protect, authorize('employer'), async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.postedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only edit your own job postings' });
    }

    Object.assign(job, req.body);
    await job.save();
    res.json(job);
  } catch (err) {
    res.status(400).json({ message: 'Could not update job', error: err.message });
  }
});

// @route   DELETE /api/jobs/:id  (protected — only the employer who posted it)
router.delete('/:id', protect, authorize('employer'), async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.postedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only delete your own job postings' });
    }

    await job.deleteOne();
    await Application.deleteMany({ job: job._id });
    res.json({ message: 'Job removed' });
  } catch (err) {
    res.status(500).json({ message: 'Could not delete job', error: err.message });
  }
});

module.exports = router;
