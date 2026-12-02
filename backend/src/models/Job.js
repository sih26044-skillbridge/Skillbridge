const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'RecruiterProfile', required: true },
    title: { type: String, required: true },
    companyName: { type: String, required: true },
    description: { type: String, required: true },
    location: { type: String, default: '' },
    jobType: {
      type: String,
      enum: ['Full-time', 'Part-time', 'Internship', 'Remote', 'Contract'],
      default: 'Internship',
    },
    experienceLevel: {
      type: String,
      enum: ['Intern', 'Entry-level', 'Mid-level', 'Senior-level'],
      default: 'Entry-level',
    },
    salaryRange: { type: String, default: '' },
    applicationDeadline: { type: Date, default: null },
    externalUrl: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    isFlagged: { type: Boolean, default: false },
    flagCount: { type: Number, default: 0 },
    flaggedAt: { type: Date, default: null },
    reports: [
      {
        reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        reason: { type: String, required: true },
        details: { type: String, default: '' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    requiredSkills: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Skill' }],
  },
  {
    timestamps: true,
  }
);

jobSchema.index({ title: 'text', description: 'text', companyName: 'text', location: 'text' });

module.exports = mongoose.model('Job', jobSchema);

