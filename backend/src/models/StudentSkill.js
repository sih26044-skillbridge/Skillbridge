const mongoose = require('mongoose');

const studentSkillSchema = new mongoose.Schema(
  {
    studentProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    skill: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', required: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', default: null },
    isManuallyAdded: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

studentSkillSchema.index({ studentProfile: 1, skill: 1 }, { unique: true });

module.exports = mongoose.model('StudentSkill', studentSkillSchema);

