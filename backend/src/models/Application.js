const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    studentProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    status: {
      type: String,
      enum: ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Rejected', 'Selected', 'Withdrawn'],
      default: 'Applied',
    },
    withdrawalReason: {
      type: String,
      enum: [
        'I received another job offer.',
        'I am no longer interested in this position.',
        'The job role does not match my career goals.',
        'I accepted an offer from another company.',
        'I am not available for the interview.',
        'I applied by mistake.',
        'Personal reasons.',
        'Other (please specify).',
      ],
      default: null,
    },
    withdrawalDetails: { type: String, default: '' },
    withdrawnAt: { type: Date, default: null },
    coverLetter: { type: String, default: '' },
    statusNote: { type: String, default: '' },
    statusUpdatedAt: { type: Date, default: null },
    interviewDetails: {
      scheduledAt: { type: Date, default: null },
      mode: { type: String, enum: ['', 'Online', 'In-person', 'Phone'], default: '' },
      meetingLink: { type: String, default: '' },
      location: { type: String, default: '' },
    },
    appliedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

applicationSchema.index({ studentProfile: 1, job: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);

