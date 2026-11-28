const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema(
  {
    studentProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    fileName: { type: String, default: '' },
    filePath: { type: String, default: '' },
    rawText: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Resume', resumeSchema);

