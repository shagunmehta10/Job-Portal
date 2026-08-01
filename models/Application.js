// models/Application.js
// Represents one candidate applying to one job. This is the join between
// Worker/Candidate and Job, and it's what powers both the candidate's
// "Application Dashboard" and the employer's "ATS" view.

const mongoose = require('mongoose');

const STATUSES = ['Applied', 'Under Review', 'Interviewing', 'Rejected', 'Hired'];

const applicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'Applied',
    },
    // A light audit trail so both sides can see how the application progressed.
    statusHistory: [
      {
        status: { type: String, enum: STATUSES },
        changedAt: { type: Date, default: Date.now },
      },
    ],
    coverNote: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

// A candidate can only apply to a given job once.
applicationSchema.index({ job: 1, candidate: 1 }, { unique: true });
// Fast lookups for "all applicants to job X" (ATS) and "all applications by candidate Y".
applicationSchema.index({ job: 1, status: 1 });
applicationSchema.index({ candidate: 1, createdAt: -1 });

applicationSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model('Application', applicationSchema);
