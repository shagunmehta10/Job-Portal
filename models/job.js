// models/job.js
// Schema for job postings. Owned by an Employer (postedBy).

const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    location: {
      type: String,
      default: 'Remote',
    },
    salary: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 0 },
      currency: { type: String, default: 'INR' },
    },
    jobType: {
      type: String,
      enum: ['Full-time', 'Part-time', 'Contract', 'Internship', 'Temporary', 'Remote'],
      default: 'Full-time',
    },
    skillsRequired: {
      type: [String],
      default: [],
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Powers full-text search across title/description/skills (section 4:
// "Full-Text Search"). Weighting title highest so title matches rank first.
jobSchema.index(
  { title: 'text', description: 'text', skillsRequired: 'text', companyName: 'text' },
  { weights: { title: 5, skillsRequired: 3, companyName: 2, description: 1 } }
);

// Common filter combo — speeds up the browse/search endpoint.
jobSchema.index({ isActive: 1, createdAt: -1 });
jobSchema.index({ location: 1 });
jobSchema.index({ jobType: 1 });

module.exports = mongoose.model('Job', jobSchema);
