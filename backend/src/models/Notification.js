const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: [
        'application_submitted',
        'application_status',
        'application_withdrawn',
        'job_match',
        'resume_parsed',
        'admin_student_registered',
        'admin_recruiter_registered',
        'admin_job_posted',
        'admin_application_activity',
        'general',
      ],
      default: 'general',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    icon: {
      type: String,
      enum: ['send', 'briefcase', 'sparkles', 'filetext', 'clock', 'bell'],
      default: 'bell',
    },
    isRead: { type: Boolean, default: false },
    // Link to related resource for click-through navigation
    linkUrl: { type: String, default: '' },
    // Prevent duplicate notifications for the same event
    // e.g. "application_submitted:<applicationId>"
    eventKey: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

// Index for fast per-user queries sorted by newest first
notificationSchema.index({ user: 1, createdAt: -1 });

// Unique constraint to prevent duplicate notifications for the same event per user
notificationSchema.index({ user: 1, eventKey: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Notification', notificationSchema);

