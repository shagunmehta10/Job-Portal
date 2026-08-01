// models/worker.js
// Schema for job seeker profiles.

const mongoose = require('mongoose');

const workerSchema = new mongoose.Schema(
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
      select: false, // never return the hash by default
    },
    skills: {
      type: [String],
      default: [],
    },
    experience: {
      type: String, // e.g. "2 years", "Entry level"
      default: '',
    },
    contact: {
      phone: { type: String, default: '' },
      location: { type: String, default: '' },
    },
    resumeUrl: {
      type: String,
      default: '',
    },
    appliedJobs: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Job',
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Worker', workerSchema);
