const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    adminUsername: { type: String, default: 'System' },
    action: { type: String, required: true, index: true },
    targetType: {
      type: String,
      enum: ['user', 'recruiter', 'job', 'skill', 'feedback', 'announcement', 'settings'],
      required: true,
    },
    targetId: { type: String, default: '' },
    targetLabel: { type: String, default: '' },
    details: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
