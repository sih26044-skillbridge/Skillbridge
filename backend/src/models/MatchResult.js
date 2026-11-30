const mongoose = require('mongoose');

const matchResultSchema = new mongoose.Schema(
  {
    studentProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    matchScore: { type: Number, default: 0.0 },
    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    calculatedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

matchResultSchema.index({ studentProfile: 1, job: 1 }, { unique: true });

module.exports = mongoose.model('MatchResult', matchResultSchema);

