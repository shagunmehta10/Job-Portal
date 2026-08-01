// models/User.js
// A single collection for everyone who logs in — Candidates, Employers, and
// Admins — distinguished by `role`. Keeping one collection makes auth simple
// (one login form, one JWT shape) while `candidateProfile` / `employerProfile`
// hold the fields that only make sense for that role.

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false, // never returned by default
    },
    role: {
      type: String,
      enum: ['candidate', 'employer', 'admin'],
      default: 'candidate',
      required: true,
    },

    // --- Candidate-only fields ---
    candidateProfile: {
      skills: { type: [String], default: [] },
      education: [
        {
          school: String,
          degree: String,
          fieldOfStudy: String,
          startYear: Number,
          endYear: Number,
        },
      ],
      experience: [
        {
          title: String,
          company: String,
          startDate: Date,
          endDate: Date,
          description: String,
        },
      ],
      profilePicture: { type: String, default: '' }, // URL/path to uploaded image
      resumeUrl: { type: String, default: '' }, // URL/path to uploaded PDF
      contact: {
        phone: { type: String, default: '' },
        location: { type: String, default: '' },
      },
    },

    // --- Employer-only fields ---
    employerProfile: {
      companyName: { type: String, default: '' },
      companyDescription: { type: String, default: '' },
      companyLogo: { type: String, default: '' }, // URL/path to uploaded logo
      website: { type: String, default: '' },
    },

    // --- Password reset ---
    resetPasswordTokenHash: { type: String, select: false },
    resetPasswordExpire: { type: Date, select: false },
  },
  { timestamps: true }
);

// Helpful for the ATS / admin dashboards.
userSchema.index({ role: 1 });

module.exports = mongoose.model('User', userSchema);
