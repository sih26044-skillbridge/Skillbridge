/**
 * Admin Operations Controller — recruiter verification, bulk moderation, expired/flagged job tools,
 * skill merging, audit logs, and platform settings.
 */

const {
  User,
  StudentProfile,
  RecruiterProfile,
  StudentSkill,
  Job,
  Application,
  Resume,
  Skill,
  MatchResult,
  Notification,
  Feedback,
  Roadmap,
  AuditLog,
  PlatformSettings,
} = require('../models');
const {
  recordAdminAction,
  getPlatformSettings,
  parseListQuery,
  canQueryModel,
} = require('../utils/adminHelpers');

async function cascadeDeleteUsers(userIds) {
  if (!userIds.length) return 0;

  const [studentProfiles, recruiterProfiles] = await Promise.all([
    StudentProfile.find({ user: { $in: userIds } }),
    RecruiterProfile.find({ user: { $in: userIds } }),
  ]);

  const studentIds = studentProfiles.map((sp) => sp._id);
  const recruiterIds = recruiterProfiles.map((rp) => rp._id);

  const cleanupTasks = [
    Notification.deleteMany({ user: { $in: userIds } }),
    Feedback.deleteMany({ user: { $in: userIds } }),
    Roadmap.deleteMany({ user: { $in: userIds } }),
  ];

  if (studentIds.length) {
    cleanupTasks.push(
      Application.deleteMany({ studentProfile: { $in: studentIds } }),
      StudentSkill.deleteMany({ studentProfile: { $in: studentIds } }),
      Resume.deleteMany({ studentProfile: { $in: studentIds } }),
      MatchResult.deleteMany({ studentProfile: { $in: studentIds } }),
      StudentProfile.deleteMany({ _id: { $in: studentIds } })
    );
  }

  if (recruiterIds.length) {
    const recruiterJobs = await Job.find({ recruiter: { $in: recruiterIds } }).select('_id');
    const jobIds = recruiterJobs.map((j) => j._id);
    if (jobIds.length) {
      cleanupTasks.push(
        Application.deleteMany({ job: { $in: jobIds } }),
        MatchResult.deleteMany({ job: { $in: jobIds } }),
        Job.deleteMany({ _id: { $in: jobIds } })
      );
    }
    cleanupTasks.push(RecruiterProfile.deleteMany({ _id: { $in: recruiterIds } }));
  }

  await Promise.all(cleanupTasks);
  const result = await User.deleteMany({ _id: { $in: userIds } });
  return result?.deletedCount ?? userIds.length;
}

// PATCH /api/admin/recruiters/:id/verify
const verifyRecruiter = async (req, res, next) => {
  try {
    const targetId = req.params.id;
    const status = String(req.body?.status || '').trim().toLowerCase();
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 400) : '';

    if (!['verified', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ detail: 'status must be verified, rejected, or pending.' });
    }

    let profile = await RecruiterProfile.findById(targetId);
    if (!profile) {
      profile = await RecruiterProfile.findOne({ user: targetId });
    }
    if (!profile) {
      return res.status(404).json({ detail: 'Recruiter profile not found.' });
    }

    profile.verificationStatus = status;
    profile.verificationNote = note;
    profile.verifiedAt = status === 'verified' ? new Date() : null;
    profile.verifiedBy = status === 'pending' ? null : req.user._id;
    await profile.save();

    if (canQueryModel(Notification, 'create') && profile.user) {
      const notifTitle =
        status === 'verified'
          ? 'Company Profile Verified'
          : status === 'rejected'
            ? 'Company Verification Update'
            : 'Company Verification Reset';
      const notifMsg =
        status === 'verified'
          ? `Your company profile "${profile.companyName}" has been verified by SkillBridge Administration.`
          : status === 'rejected'
            ? `Your company verification for "${profile.companyName}" was not approved.${note ? ` Note: ${note}` : ''}`
            : `Verification status for "${profile.companyName}" was reset to pending review.`;

      await Notification.create({
        user: profile.user,
        type: 'general',
        title: notifTitle,
        message: notifMsg,
        icon: status === 'verified' ? 'check' : 'alert',
        linkUrl: '/recruiter/profile',
        eventKey: `recruiter_verify:${profile._id.toString()}:${status}:${Date.now()}`,
      });
    }

    await recordAdminAction({
      req,
      action: status === 'verified' ? 'recruiter_verify' : status === 'rejected' ? 'recruiter_reject' : 'recruiter_reset',
      targetType: 'recruiter',
      targetId: profile._id.toString(),
      targetLabel: profile.companyName,
      details: note ? `Status -> ${status}. Note: ${note}` : `Status -> ${status}`,
    });

    return res.status(200).json({
      message: `Recruiter "${profile.companyName}" marked as ${status}.`,
      verification_status: profile.verificationStatus,
      verification_note: profile.verificationNote,
      verified_at: profile.verifiedAt,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/users/bulk
const bulkUserAction = async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter(Boolean) : [];
    const action = String(req.body?.action || '').trim().toLowerCase();

    if (!ids.length) {
      return res.status(400).json({ detail: 'Select at least one user account.' });
    }
    if (!['activate', 'suspend', 'delete'].includes(action)) {
      return res.status(400).json({ detail: 'Invalid bulk user action.' });
    }

    const selfId = req.user._id.toString();
    const safeIds = ids.filter((id) => String(id) !== selfId);
    if (!safeIds.length) {
      return res.status(400).json({ detail: 'You cannot perform bulk moderation on your own account.' });
    }

    let affectedCount = 0;
    if (action === 'activate' || action === 'suspend') {
      const result = await User.updateMany(
        { _id: { $in: safeIds } },
        { $set: { isActive: action === 'activate' } }
      );
      affectedCount = result?.modifiedCount ?? safeIds.length;
    } else if (action === 'delete') {
      affectedCount = await cascadeDeleteUsers(safeIds);
    }

    await recordAdminAction({
      req,
      action: `users_bulk_${action}`,
      targetType: 'user',
      targetId: `${safeIds.length}_users`,
      targetLabel: `${safeIds.length} selected users`,
      details: `Bulk ${action} applied to ${affectedCount} user(s)`,
    });

    return res.status(200).json({
      message: `Bulk ${action} completed (${affectedCount} affected).`,
      affected_count: affectedCount,
      skipped_self: safeIds.length < ids.length,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/jobs/close-expired
const closeExpiredJobs = async (req, res, next) => {
  try {
    const now = new Date();
    const result = await Job.updateMany(
      { isActive: true, applicationDeadline: { $ne: null, $lt: now } },
      { $set: { isActive: false } }
    );
    const modifiedCount = result?.modifiedCount ?? 0;

    await recordAdminAction({
      req,
      action: 'jobs_close_expired',
      targetType: 'job',
      targetLabel: 'Expired active listings',
      details: `Closed ${modifiedCount} expired active job posting(s)`,
    });

    return res.status(200).json({
      message: modifiedCount
        ? `Closed ${modifiedCount} expired active job posting(s).`
        : 'No expired active job postings found.',
      modified_count: modifiedCount,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/jobs/:id/dismiss-flags
const dismissJobFlags = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ detail: 'Job not found.' });

    job.isFlagged = false;
    job.flagCount = 0;
    job.flaggedAt = null;
    job.reports = [];
    await job.save();

    await recordAdminAction({
      req,
      action: 'job_dismiss_flags',
      targetType: 'job',
      targetId: job._id.toString(),
      targetLabel: job.title,
      details: 'Cleared reported flags on job listing',
    });

    return res.status(200).json({
      message: `Cleared flags on "${job.title}".`,
      is_flagged: false,
      flag_count: 0,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/jobs/bulk
const bulkJobAction = async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter(Boolean) : [];
    const action = String(req.body?.action || '').trim().toLowerCase();

    if (!ids.length) {
      return res.status(400).json({ detail: 'Select at least one job posting.' });
    }
    if (!['activate', 'deactivate', 'delete', 'dismiss_flags'].includes(action)) {
      return res.status(400).json({ detail: 'Invalid bulk job action.' });
    }

    let affectedCount = 0;
    if (action === 'activate' || action === 'deactivate') {
      const result = await Job.updateMany(
        { _id: { $in: ids } },
        { $set: { isActive: action === 'activate' } }
      );
      affectedCount = result?.modifiedCount ?? ids.length;
    } else if (action === 'dismiss_flags') {
      const result = await Job.updateMany(
        { _id: { $in: ids } },
        { $set: { isFlagged: false, flagCount: 0, flaggedAt: null, reports: [] } }
      );
      affectedCount = result?.modifiedCount ?? ids.length;
    } else if (action === 'delete') {
      await Promise.all([
        Application.deleteMany({ job: { $in: ids } }),
        MatchResult.deleteMany({ job: { $in: ids } }),
      ]);
      const result = await Job.deleteMany({ _id: { $in: ids } });
      affectedCount = result?.deletedCount ?? ids.length;
    }

    await recordAdminAction({
      req,
      action: `jobs_bulk_${action}`,
      targetType: 'job',
      targetId: `${ids.length}_jobs`,
      targetLabel: `${ids.length} selected jobs`,
      details: `Bulk ${action} applied to ${affectedCount} job(s)`,
    });

    return res.status(200).json({
      message: `Bulk ${action.replace('_', ' ')} completed (${affectedCount} affected).`,
      affected_count: affectedCount,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/skills/merge
const mergeAdminSkills = async (req, res, next) => {
  try {
    const { source_skill_id: sourceId, target_skill_id: targetId } = req.body || {};
    if (!sourceId || !targetId) {
      return res.status(400).json({ detail: 'Both source_skill_id and target_skill_id are required.' });
    }
    if (String(sourceId) === String(targetId)) {
      return res.status(400).json({ detail: 'Source and target skills must be different.' });
    }

    const [sourceSkill, targetSkill] = await Promise.all([
      Skill.findById(sourceId),
      Skill.findById(targetId),
    ]);

    if (!sourceSkill || !targetSkill) {
      return res.status(404).json({ detail: 'Source or target skill not found.' });
    }

    // Reassign StudentSkill records cleanly without violating unique (studentProfile, skill) pairs
    const sourceLinks = await StudentSkill.find({ skill: sourceSkill._id });
    for (const link of sourceLinks) {
      const existingTarget = await StudentSkill.findOne({
        studentProfile: link.studentProfile,
        skill: targetSkill._id,
      });
      if (existingTarget) {
        await StudentSkill.deleteOne({ _id: link._id });
      } else {
        link.skill = targetSkill._id;
        await link.save();
      }
    }

    // Reassign Job.requiredSkills arrays while preserving uniqueness
    const jobsWithSource = await Job.find({ requiredSkills: sourceSkill._id });
    for (const job of jobsWithSource) {
      const nextIds = [];
      const seen = new Set();
      for (const id of job.requiredSkills || []) {
        const mapped = id.toString() === sourceSkill._id.toString() ? targetSkill._id : id;
        const key = mapped.toString();
        if (!seen.has(key)) {
          seen.add(key);
          nextIds.push(mapped);
        }
      }
      job.requiredSkills = nextIds;
      await job.save();
    }

    await Skill.deleteOne({ _id: sourceSkill._id });

    await recordAdminAction({
      req,
      action: 'skill_merge',
      targetType: 'skill',
      targetId: targetSkill._id.toString(),
      targetLabel: `${sourceSkill.name} -> ${targetSkill.name}`,
      details: `Merged "${sourceSkill.name}" into "${targetSkill.name}" (${sourceLinks.length} student links, ${jobsWithSource.length} jobs updated)`,
    });

    return res.status(200).json({
      message: `Merged "${sourceSkill.name}" into "${targetSkill.name}".`,
      merged_student_links: sourceLinks.length,
      updated_jobs: jobsWithSource.length,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/feedback/bulk-delete
const bulkDeleteFeedback = async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter(Boolean) : [];
    if (!ids.length) {
      return res.status(400).json({ detail: 'Select at least one feedback entry.' });
    }
    const result = await Feedback.deleteMany({ _id: { $in: ids } });
    const deletedCount = result?.deletedCount ?? ids.length;

    await recordAdminAction({
      req,
      action: 'feedback_bulk_delete',
      targetType: 'feedback',
      targetId: `${ids.length}_items`,
      targetLabel: `${deletedCount} feedback entries`,
      details: `Bulk deleted ${deletedCount} feedback submission(s)`,
    });

    return res.status(200).json({
      message: `Deleted ${deletedCount} feedback submission(s).`,
      deleted_count: deletedCount,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/audit-logs
const listAuditLogs = async (req, res, next) => {
  try {
    const query = req.query || {};
    const { page, limit, dateRange } = parseListQuery(query);
    const filter = {};

    if (query.target_type && query.target_type !== 'all') {
      filter.targetType = query.target_type;
    }
    if (query.action && query.action !== 'all') {
      filter.action = query.action;
    }
    if (dateRange) {
      filter.createdAt = dateRange;
    }
    if (query.search && String(query.search).trim()) {
      const regex = new RegExp(String(query.search).trim(), 'i');
      filter.$or = [
        { adminUsername: regex },
        { action: regex },
        { targetLabel: regex },
        { details: regex },
      ];
    }

    const [total, logs] = await Promise.all([
      AuditLog.countDocuments(filter),
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    return res.status(200).json({
      items: logs.map((log) => ({
        id: log._id.toString(),
        admin_id: log.admin ? log.admin.toString() : null,
        admin_username: log.adminUsername || 'Admin',
        action: log.action,
        target_type: log.targetType,
        target_id: log.targetId || '',
        target_label: log.targetLabel || '',
        details: log.details || '',
        created_at: log.createdAt,
      })),
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/settings
const getAdminSettings = async (req, res, next) => {
  try {
    const settings = await getPlatformSettings();
    return res.status(200).json({
      require_recruiter_approval: settings.requireRecruiterApproval,
      max_active_jobs_per_recruiter: settings.maxActiveJobsPerRecruiter,
      allow_student_registration: settings.allowStudentRegistration,
      allow_recruiter_registration: settings.allowRecruiterRegistration,
      maintenance_banner: settings.maintenanceBanner,
      updated_at: settings.updatedAt,
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/admin/settings
const updateAdminSettings = async (req, res, next) => {
  try {
    const body = req.body || {};
    const maxJobsRaw = Number(body.max_active_jobs_per_recruiter ?? 25);
    if (!Number.isFinite(maxJobsRaw) || maxJobsRaw < 0 || maxJobsRaw > 1000) {
      return res.status(400).json({
        detail: 'max_active_jobs_per_recruiter must be a number between 0 and 1000.',
      });
    }

    const updateFields = {
      key: 'global',
      requireRecruiterApproval: Boolean(body.require_recruiter_approval),
      maxActiveJobsPerRecruiter: Math.floor(maxJobsRaw),
      allowStudentRegistration:
        body.allow_student_registration !== undefined ? Boolean(body.allow_student_registration) : true,
      allowRecruiterRegistration:
        body.allow_recruiter_registration !== undefined ? Boolean(body.allow_recruiter_registration) : true,
      maintenanceBanner:
        typeof body.maintenance_banner === 'string' ? body.maintenance_banner.trim().slice(0, 300) : '',
      updatedBy: req.user?._id || null,
    };

    const doc = await PlatformSettings.findOneAndUpdate(
      { key: 'global' },
      { $set: updateFields },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await recordAdminAction({
      req,
      action: 'settings_update',
      targetType: 'settings',
      targetId: 'global',
      targetLabel: 'Platform Governance Settings',
      details: `Approval required: ${doc.requireRecruiterApproval}, max active jobs: ${doc.maxActiveJobsPerRecruiter}, student reg: ${doc.allowStudentRegistration}, recruiter reg: ${doc.allowRecruiterRegistration}`,
    });

    return res.status(200).json({
      message: 'Platform settings saved.',
      require_recruiter_approval: doc.requireRecruiterApproval,
      max_active_jobs_per_recruiter: doc.maxActiveJobsPerRecruiter,
      allow_student_registration: doc.allowStudentRegistration,
      allow_recruiter_registration: doc.allowRecruiterRegistration,
      maintenance_banner: doc.maintenanceBanner,
      updated_at: doc.updatedAt,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  cascadeDeleteUsers,
  verifyRecruiter,
  bulkUserAction,
  closeExpiredJobs,
  dismissJobFlags,
  bulkJobAction,
  mergeAdminSkills,
  bulkDeleteFeedback,
  listAuditLogs,
  getAdminSettings,
  updateAdminSettings,
};
