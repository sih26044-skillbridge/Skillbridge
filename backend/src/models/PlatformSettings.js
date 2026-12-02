const mongoose = require('mongoose');

const platformSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true },
    requireRecruiterApproval: { type: Boolean, default: false },
    maxActiveJobsPerRecruiter: { type: Number, default: 25, min: 0 },
    allowStudentRegistration: { type: Boolean, default: true },
    allowRecruiterRegistration: { type: Boolean, default: true },
    maintenanceBanner: { type: String, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('PlatformSettings', platformSettingsSchema);
