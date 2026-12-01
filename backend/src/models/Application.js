const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    studentProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    status: {
      type: String,
      enum: ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Rejected', 'Selected'],
      default: 'Applied',
    },
    coverLetter: { type: String, default: '' },
    statusNote: { type: String, default: '' },
    statusUpdatedAt: { type: Date, default: null },
    appliedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

applicationSchema.index({ studentProfile: 1, job: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);

