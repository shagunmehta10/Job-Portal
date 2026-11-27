// routes/userRoutes.js
// Candidate profile management (skills, education, experience, resume,
// profile picture) and Employer company profile management + public page.

const express = require('express');
const path = require('path');
const fs = require('fs');
const Application = require('../models/Application');
const User = require('../models/User');
const Job = require('../models/job');
const { protect, authorize } = require('../middleware/auth');
const { resumeUpload, avatarUpload, logoUpload } = require('../utils/upload');

const router = express.Router();


/**
 * Authenticated resume download.
 * Candidates can access their own resume.
 * Employers can access resumes only for applicants to their own jobs.
 * Admins can access resumes for administration.
 */
router.get('/resume/:candidateId', protect, async (req, res) => {
  try {
    const candidate = await User.findOne({
      _id: req.params.candidateId,
      role: 'candidate'
    });

    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    let allowed = req.user.role === 'admin';

    if (req.user.role === 'candidate') {
      allowed = candidate._id.toString() === req.user.id;
    }

    if (req.user.role === 'employer') {
      const applications = await Application.find({
        candidate: candidate._id
      }).populate('job', 'postedBy');

      allowed = applications.some(
        (application) =>
          application.job &&
          application.job.postedBy.toString() === req.user.id
      );
    }

    if (!allowed) {
      return res.status(403).json({ message: 'You are not allowed to access this resume' });
    }

    const storedPath = candidate.candidateProfile?.resumeUrl;
    if (!storedPath) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    const filename = path.basename(storedPath);
    if (!filename.startsWith(candidate._id.toString() + '-')) {
      return res.status(400).json({ message: 'Invalid resume file reference' });
    }

    const filePath = path.join(__dirname, '..', 'uploads', 'resumes', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Resume file is unavailable' });
    }

    res.download(filePath, 'resume.pdf');
  } catch (err) {
    res.status(500).json({ message: 'Could not download resume' });
  }
});

// ---------- Candidate profile ----------

// @route   GET /api/users/profile  (protected — the logged-in user's own profile)
router.get('/profile', protect, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: 'Profile not found' });
  res.json(user);
});

// @route   PUT /api/users/candidate-profile  (protected — candidates only)
// body: { skills: [...], education: [...], experience: [...], contact: {...} }
router.put('/candidate-profile', protect, authorize('candidate'), async (req, res) => {
  try {
    const { skills, education, experience, contact } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        $set: {
          ...(skills !== undefined && { 'candidateProfile.skills': skills }),
          ...(education !== undefined && { 'candidateProfile.education': education }),
          ...(experience !== undefined && { 'candidateProfile.experience': experience }),
          ...(contact !== undefined && { 'candidateProfile.contact': contact }),
        },
      },
      { new: true, runValidators: true }
    );
    res.json(user);
  } catch (err) {
    res.status(400).json({ message: 'Could not update profile', error: err.message });
  }
});

// @route   POST /api/users/candidate-profile/resume  (protected — candidates only)
router.post(
  '/candidate-profile/resume',
  protect,
  authorize('candidate'),
  resumeUpload.single('resume'),
  async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const storedResumePath = `/uploads/resumes/${req.file.filename}`;
    const resumeUrl = `/api/users/resume/${req.user.id}`;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { 'candidateProfile.resumeUrl': storedResumePath } },
      { new: true }
    );
    res.json({ resumeUrl, user });
  }
);

// @route   POST /api/users/candidate-profile/avatar  (protected — candidates only)
router.post(
  '/candidate-profile/avatar',
  protect,
  authorize('candidate'),
  avatarUpload.single('avatar'),
  async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const profilePicture = `/uploads/avatars/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { 'candidateProfile.profilePicture': profilePicture } },
      { new: true }
    );
    res.json({ profilePicture, user });
  }
);

// ---------- Employer / company profile ----------

// @route   PUT /api/users/employer-profile  (protected — employers only)
router.put('/employer-profile', protect, authorize('employer'), async (req, res) => {
  try {
    const { companyName, companyDescription, website } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        $set: {
          ...(companyName !== undefined && { 'employerProfile.companyName': companyName }),
          ...(companyDescription !== undefined && {
            'employerProfile.companyDescription': companyDescription,
          }),
          ...(website !== undefined && { 'employerProfile.website': website }),
        },
      },
      { new: true, runValidators: true }
    );
    res.json(user);
  } catch (err) {
    res.status(400).json({ message: 'Could not update company profile', error: err.message });
  }
});

// @route   POST /api/users/employer-profile/logo  (protected — employers only)
router.post(
  '/employer-profile/logo',
  protect,
  authorize('employer'),
  logoUpload.single('logo'),
  async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const companyLogo = `/uploads/logos/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { 'employerProfile.companyLogo': companyLogo } },
      { new: true }
    );
    res.json({ companyLogo, user });
  }
);

// @route   GET /api/users/company/:employerId  (PUBLIC — company profile page)
// Shows the company description/logo plus their currently active job listings.
router.get('/company/:employerId', async (req, res) => {
  try {
    const employer = await User.findOne({ _id: req.params.employerId, role: 'employer' });
    if (!employer) return res.status(404).json({ message: 'Company not found' });

    const jobs = await Job.find({ postedBy: employer._id, isActive: true }).sort({
      createdAt: -1,
    });

    res.json({
      companyName: employer.employerProfile.companyName || employer.name,
      companyDescription: employer.employerProfile.companyDescription,
      companyLogo: employer.employerProfile.companyLogo,
      website: employer.employerProfile.website,
      openRoles: jobs,
    });
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch company profile', error: err.message });
  }
});

module.exports = router;
