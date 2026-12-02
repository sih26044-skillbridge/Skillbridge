/**
 * Admin Controller — dashboard telemetry & time-series analytics, user/recruiter moderation,
 * expired/flagged job moderation, paginated applications, skill catalog & gap insights,
 * announcements, and PDF report.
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
} = require('../models');
const { createTextPdf, wrapPdfText } = require('../utils/pdf');
const {
  recordAdminAction,
  parseListQuery,
  buildPaginatedResponse,
  canQueryModel,
} = require('../utils/adminHelpers');
const { cascadeDeleteUsers } = require('./adminOpsController');

const RANGE_DAYS = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

function buildTimeBuckets(rangeKey, now) {
  const buckets = [];
  if (rangeKey === '7d') {
    for (let i = 6; i >= 0; i -= 1) {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - i);
      const end = new Date(start);
      end.setHours(23, 59, 59, 999);
      buckets.push({
        label: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        startMs: start.getTime(),
        endMs: end.getTime(),
        users: 0,
        jobs: 0,
        applications: 0,
        selections: 0,
      });
    }
    return buckets;
  }

  if (rangeKey === '30d' || rangeKey === '90d') {
    const totalDays = RANGE_DAYS[rangeKey];
    const bucketCount = 6;
    const spanDays = totalDays / bucketCount;
    const rangeStart = new Date(now);
    rangeStart.setHours(0, 0, 0, 0);
    rangeStart.setDate(rangeStart.getDate() - totalDays + 1);

    for (let i = 0; i < bucketCount; i += 1) {
      const start = new Date(rangeStart.getTime() + i * spanDays * 86400000);
      const end =
        i === bucketCount - 1
          ? new Date(now)
          : new Date(rangeStart.getTime() + (i + 1) * spanDays * 86400000 - 1);
      buckets.push({
        label: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        startMs: start.getTime(),
        endMs: end.getTime(),
        users: 0,
        jobs: 0,
        applications: 0,
        selections: 0,
      });
    }
    return buckets;
  }

  // 'all' -> last 6 calendar months
  for (let i = 5; i >= 0; i -= 1) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1, 0, 0, 0, 0);
    const end =
      i === 0
        ? new Date(now)
        : new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
    buckets.push({
      label: start.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      startMs: start.getTime(),
      endMs: end.getTime(),
      users: 0,
      jobs: 0,
      applications: 0,
      selections: 0,
    });
  }
  return buckets;
}

function assignIntoBucket(buckets, dateVal, field) {
  if (!dateVal) return;
  const ms = new Date(dateVal).getTime();
  if (Number.isNaN(ms)) return;
  for (const b of buckets) {
    if (ms >= b.startMs && ms <= b.endMs) {
      b[field] += 1;
      break;
    }
  }
}

async function computeDashboardAnalytics(rangeKey, statusBreakdown, totalJobs, totalApplications) {
  const now = new Date();
  const buckets = buildTimeBuckets(rangeKey, now);
  const rangeStart = buckets.length ? new Date(buckets[0].startMs) : null;

  let pendingVerifications = 0;
  let flaggedJobs = 0;
  let expiredActiveJobs = 0;
  let newUsers = 0;
  let newJobs = 0;
  let newApplications = 0;
  let newSelections = 0;
  let topCompanies = [];
  let topColleges = [];

  try {
    if (canQueryModel(RecruiterProfile, 'countDocuments')) {
      pendingVerifications = await RecruiterProfile.countDocuments({ verificationStatus: 'pending' });
    }
    if (canQueryModel(Job, 'countDocuments')) {
      [flaggedJobs, expiredActiveJobs] = await Promise.all([
        Job.countDocuments({ isFlagged: true }),
        Job.countDocuments({ isActive: true, applicationDeadline: { $ne: null, $lt: now } }),
      ]);
    }

    if (canQueryModel(User, 'find') && canQueryModel(Job, 'find') && canQueryModel(Application, 'find')) {
      const userFilter = rangeKey === 'all' ? {} : { dateJoined: { $gte: rangeStart } };
      const jobFilter = rangeKey === 'all' ? {} : { createdAt: { $gte: rangeStart } };
      const appFilter = rangeKey === 'all' ? {} : { appliedAt: { $gte: rangeStart } };

      const [usersInRange, jobsInRange, appsInRange] = await Promise.all([
        User.find(userFilter).select('dateJoined'),
        Job.find(jobFilter).select('createdAt'),
        Application.find(appFilter).select('appliedAt status'),
      ]);

      newUsers = usersInRange.length;
      newJobs = jobsInRange.length;
      newApplications = appsInRange.length;

      for (const u of usersInRange) assignIntoBucket(buckets, u.dateJoined, 'users');
      for (const j of jobsInRange) assignIntoBucket(buckets, j.createdAt, 'jobs');
      for (const a of appsInRange) {
        assignIntoBucket(buckets, a.appliedAt, 'applications');
        if (a.status === 'Selected') {
          newSelections += 1;
          assignIntoBucket(buckets, a.appliedAt, 'selections');
        }
      }
    }

    if (canQueryModel(Job, 'aggregate') && canQueryModel(Application, 'aggregate')) {
      const [companyAgg, collegeAgg] = await Promise.all([
        Application.aggregate([
          { $lookup: { from: 'jobs', localField: 'job', foreignField: '_id', as: 'jobDoc' } },
          { $unwind: '$jobDoc' },
          {
            $group: {
              _id: '$jobDoc.companyName',
              applications: { $sum: 1 },
              selections: { $sum: { $cond: [{ $eq: ['$status', 'Selected'] }, 1, 0] } },
            },
          },
          { $sort: { applications: -1, selections: -1 } },
          { $limit: 5 },
        ]),
        canQueryModel(StudentProfile, 'aggregate')
          ? StudentProfile.aggregate([
              { $match: { college: { $nin: ['', null] } } },
              { $group: { _id: '$college', students: { $sum: 1 } } },
              { $sort: { students: -1 } },
              { $limit: 5 },
            ])
          : [],
      ]);

      topCompanies = companyAgg.map((c) => ({
        company_name: c._id || 'Unknown Company',
        applications: c.applications,
        selections: c.selections,
      }));
      topColleges = collegeAgg.map((c) => ({
        college: c._id,
        students: c.students,
      }));
    }
  } catch {
    // Graceful degradation for mocked tests
  }

  const stageCounts = {};
  for (const s of statusBreakdown) {
    stageCounts[s.status] = s.count;
  }
  const selectedCount = stageCounts.Selected || 0;
  const interviewCount = (stageCounts['Interview Scheduled'] || 0) + selectedCount;
  const shortlistCount = (stageCounts.Shortlisted || 0) + interviewCount;
  const denom = Math.max(1, totalApplications);

  return {
    range: rangeKey,
    range_summary: {
      new_users: newUsers,
      new_jobs: newJobs,
      new_applications: newApplications,
      new_selections: newSelections,
      pending_verifications: pendingVerifications,
      flagged_jobs: flaggedJobs,
      expired_active_jobs: expiredActiveJobs,
    },
    conversion_metrics: {
      shortlist_rate: totalApplications ? Number(((shortlistCount / denom) * 100).toFixed(1)) : 0,
      interview_rate: totalApplications ? Number(((interviewCount / denom) * 100).toFixed(1)) : 0,
      selection_rate: totalApplications ? Number(((selectedCount / denom) * 100).toFixed(1)) : 0,
      avg_applications_per_job: totalJobs ? Number((totalApplications / totalJobs).toFixed(1)) : 0,
    },
    trends: buckets.map(({ label, users, jobs, applications, selections }) => ({
      label,
      users,
      jobs,
      applications,
      selections,
    })),
    top_companies: topCompanies,
    top_colleges: topColleges,
  };
}

// GET /api/admin/dashboard
const getDashboard = async (req, res, next) => {
  try {
    const rawRange = String(req.query?.range || '30d');
    const rangeKey = ['7d', '30d', '90d', 'all'].includes(rawRange) ? rawRange : '30d';

    const [
      totalUsers, totalAdmins, totalStudents, totalRecruiters, totalJobs, activeJobs,
      totalApplications, totalResumes, totalSkills, totalFeedback,
      appStatusGroups, recentUsers, recentJobs, recentApplications,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ $or: [{ role: 'admin' }, { isStaff: true }] }),
      StudentProfile.countDocuments(),
      RecruiterProfile.countDocuments(),
      Job.countDocuments(),
      Job.countDocuments({ isActive: true }),
      Application.countDocuments(),
      Resume.countDocuments(),
      Skill.countDocuments(),
      Feedback.countDocuments(),
      Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      User.find().sort({ dateJoined: -1 }).limit(10),
      Job.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('requiredSkills')
        .populate('recruiter'),
      Application.find()
        .sort({ appliedAt: -1 })
        .limit(8)
        .populate('studentProfile')
        .populate('job'),
    ]);

    const statusBreakdown = appStatusGroups.map((g) => ({
      status: g._id?.replace('_', ' ') || g._id || 'Applied',
      count: g.count,
    }));

    // Collect job IDs to count applications for recent jobs
    const jobIds = recentJobs.map((j) => j._id);
    const appCounts = await Application.aggregate([
      { $match: { job: { $in: jobIds } } },
      { $group: { _id: '$job', count: { $sum: 1 } } },
    ]);
    const countsMap = {};
    for (const c of appCounts) countsMap[c._id.toString()] = c.count;

    const analytics = await computeDashboardAnalytics(
      rangeKey,
      statusBreakdown,
      totalJobs,
      totalApplications
    );

    return res.status(200).json({
      statistics: {
        total_users: totalUsers,
        total_admins: totalAdmins,
        total_students: totalStudents,
        total_recruiters: totalRecruiters,
        total_jobs: totalJobs,
        active_jobs: activeJobs,
        inactive_jobs: Math.max(0, totalJobs - activeJobs),
        total_applications: totalApplications,
        total_resumes: totalResumes,
        total_skills: totalSkills,
        total_feedback: totalFeedback,
      },
      ...analytics,
      application_status_breakdown: statusBreakdown,
      recent_users: recentUsers.map((u) => ({
        id: u._id.toString(),
        username: u.username,
        email: u.email,
        role: u.role,
        is_staff: u.isStaff,
        date_joined: u.dateJoined,
      })),
      recent_jobs: recentJobs.map((j) => ({
        id: j._id.toString(),
        title: j.title,
        company_name: j.companyName,
        recruiter_company: j.recruiter?.companyName,
        location: j.location,
        job_type: j.jobType?.replace('_', '-'),
        is_active: j.isActive,
        is_flagged: Boolean(j.isFlagged),
        required_skills: (j.requiredSkills || []).map((s) => s.name || s),
        applications_count: countsMap[j._id.toString()] || 0,
        created_at: j.createdAt,
      })),
      recent_applications: recentApplications.map((a) => ({
        id: a._id.toString(),
        status: a.status?.replace('_', ' ') || a.status,
        applied_at: a.appliedAt,
        student_name: a.studentProfile?.fullName,
        job_title: a.job?.title,
        company_name: a.job?.companyName,
      })),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/users
const listUsers = async (req, res, next) => {
  try {
    const query = req.query || {};
    const { hasPagination, page, limit, dateRange } = parseListQuery(query);
    const { role, status, verification, search, sort } = query;

    const filter = {};
    if (role) filter.role = role;
    if (status === 'active') filter.isActive = true;
    else if (status === 'suspended') filter.isActive = false;
    if (dateRange) filter.dateJoined = dateRange;

    const sortSpec =
      sort === 'oldest'
        ? { dateJoined: 1 }
        : sort === 'username'
          ? { username: 1 }
          : { dateJoined: -1 };

    const users = await User.find(filter).sort(sortSpec);

    const userIds = users.map((u) => u._id);
    const [studentProfiles, recruiterProfiles] = await Promise.all([
      StudentProfile.find({ user: { $in: userIds } }),
      RecruiterProfile.find({ user: { $in: userIds } }),
    ]);

    const sMap = {};
    for (const sp of studentProfiles) sMap[sp.user.toString()] = sp;

    const rMap = {};
    for (const rp of recruiterProfiles) rMap[rp.user.toString()] = rp;

    let formatted = users.map((u) => {
      const uId = u._id.toString();
      const sp = sMap[uId];
      const rp = rMap[uId];
      return {
        id: uId,
        username: u.username,
        email: u.email,
        role: u.role,
        is_staff: u.isStaff,
        is_active: u.isActive,
        date_joined: u.dateJoined,
        student_profile: sp
          ? {
              id: sp._id.toString(),
              full_name: sp.fullName,
              college: sp.college,
              degree: sp.degree,
              graduation_year: sp.graduationYear,
              location: sp.location,
            }
          : null,
        recruiter_profile: rp
          ? {
              id: rp._id.toString(),
              company_name: rp.companyName,
              company_logo_url: rp.companyLogo
                ? `/media/company-logos/${encodeURIComponent(rp.companyLogo)}`
                : null,
              company_description: rp.companyDescription || '',
              location: rp.location,
              company_website: rp.companyWebsite,
              contact_email: rp.contactEmail || '',
              contact_phone: rp.contactPhone || '',
              verification_status: rp.verificationStatus || 'pending',
              verification_note: rp.verificationNote || '',
              verified_at: rp.verifiedAt || null,
            }
          : null,
      };
    });

    const summary = {
      total_students: formatted.filter((u) => u.role === 'student').length,
      total_recruiters: formatted.filter((u) => u.role === 'recruiter').length,
      total_admins: formatted.filter((u) => u.role === 'admin').length,
      pending_verifications: formatted.filter(
        (u) => u.role === 'recruiter' && (u.recruiter_profile?.verification_status || 'pending') === 'pending'
      ).length,
    };

    if (verification && verification !== 'all') {
      formatted = formatted.filter(
        (u) =>
          u.role === 'recruiter' &&
          (u.recruiter_profile?.verification_status || 'pending') === verification
      );
    }

    const q = (search || '').trim().toLowerCase();
    if (q) {
      formatted = formatted.filter((u) => {
        return (
          (u.username || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.student_profile?.full_name || '').toLowerCase().includes(q) ||
          (u.student_profile?.college || '').toLowerCase().includes(q) ||
          (u.recruiter_profile?.company_name || '').toLowerCase().includes(q)
        );
      });
    }

    if (!hasPagination) {
      return res.status(200).json(formatted);
    }

    return res
      .status(200)
      .json(buildPaginatedResponse(formatted, { hasPagination, page, limit }, { summary }));
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/jobs/:id/toggle-active
const toggleJobActive = async (req, res, next) => {
  try {
    const jobId = req.params.id;
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ detail: 'Job not found.' });

    job.isActive = !job.isActive;
    await job.save();

    await recordAdminAction({
      req,
      action: job.isActive ? 'job_activate' : 'job_deactivate',
      targetType: 'job',
      targetId: job._id.toString(),
      targetLabel: job.title,
      details: `${job.companyName} -> ${job.isActive ? 'Active' : 'Inactive'}`,
    });

    return res.status(200).json({
      message: `Job '${job.title}' is now ${job.isActive ? 'active' : 'inactive'}.`,
      is_active: job.isActive,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/users/:id/toggle-active
const toggleUserActive = async (req, res, next) => {
  try {
    const userId = req.params.id;
    if (req.user._id.toString() === userId) {
      return res.status(400).json({ detail: 'You cannot suspend or disable your own account.' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ detail: 'User not found.' });

    user.isActive = !user.isActive;
    await user.save();

    await recordAdminAction({
      req,
      action: user.isActive ? 'user_activate' : 'user_suspend',
      targetType: 'user',
      targetId: user._id.toString(),
      targetLabel: user.username,
      details: `Account status changed to ${user.isActive ? 'active' : 'suspended'}`,
    });

    return res.status(200).json({
      message: `User '${user.username}' is now ${user.isActive ? 'active' : 'suspended'}.`,
      is_active: user.isActive,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/users/:id/role
const updateUserRole = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const { role } = req.body;
    const allowedRoles = ['student', 'recruiter', 'admin'];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ detail: `Invalid role. Allowed: ${allowedRoles.join(', ')}.` });
    }

    if (req.user._id.toString() === userId && role !== 'admin') {
      return res.status(400).json({ detail: 'You cannot demote your own admin role.' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ detail: 'User not found.' });

    const prevRole = user.role;
    user.role = role;
    user.isStaff = role === 'admin';
    await user.save();

    if (role === 'student') {
      const existingStudent = await StudentProfile.findOne({ user: user._id });
      if (!existingStudent) {
        await StudentProfile.create({ user: user._id, fullName: user.username });
      }
    } else if (role === 'recruiter') {
      const existingRecruiter = await RecruiterProfile.findOne({ user: user._id });
      if (!existingRecruiter) {
        await RecruiterProfile.create({
          user: user._id,
          companyName: `${user.username} Organization`,
          contactEmail: user.email,
        });
      }
    }

    await recordAdminAction({
      req,
      action: 'user_role_change',
      targetType: 'user',
      targetId: user._id.toString(),
      targetLabel: user.username,
      details: `Role updated: ${prevRole} -> ${role}`,
    });

    return res.status(200).json({
      message: `Updated '${user.username}' role to ${role}.`,
      role: user.role,
      is_staff: user.isStaff,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/users/:id
const deleteUser = async (req, res, next) => {
  try {
    const userId = req.params.id;
    if (req.user._id.toString() === userId) {
      return res.status(400).json({ detail: 'You cannot delete your own account.' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ detail: 'User not found.' });

    await cascadeDeleteUsers([user._id]);

    await recordAdminAction({
      req,
      action: 'user_delete',
      targetType: 'user',
      targetId: user._id.toString(),
      targetLabel: user.username,
      details: `Deleted ${user.role} account (${user.email})`,
    });

    return res.status(200).json({ message: `Deleted user '${user.username}'.` });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/jobs — all active, inactive, expired & flagged postings for moderation
const listAdminJobs = async (req, res, next) => {
  try {
    const query = req.query || {};
    const { hasPagination, page, limit, dateRange } = parseListQuery(query);
    const { status, search, sort } = query;
    const now = new Date();

    const filter = {};
    if (dateRange) {
      filter.createdAt = dateRange;
    }

    const jobs = await Job.find(filter)
      .sort({ createdAt: -1 })
      .populate('requiredSkills')
      .populate('recruiter');

    const jobIds = jobs.map((j) => j._id);
    const appCounts = jobIds.length
      ? await Application.aggregate([
        { $match: { job: { $in: jobIds }, status: { $ne: 'Withdrawn' } } },
        { $group: { _id: '$job', count: { $sum: 1 } } },
      ])
      : [];

    const countsMap = {};
    for (const c of appCounts) countsMap[c._id.toString()] = c.count;

    let formatted = jobs.map((j) => {
      const deadline = j.applicationDeadline ? new Date(j.applicationDeadline) : null;
      const isExpired = Boolean(deadline && !Number.isNaN(deadline.getTime()) && deadline < now);
      return {
        id: j._id.toString(),
        title: j.title,
        company_name: j.companyName,
        recruiter_company: j.recruiter?.companyName || null,
        recruiter_verification_status: j.recruiter?.verificationStatus || 'pending',
        location: j.location,
        job_type: j.jobType?.replace('_', '-') || j.jobType,
        experience_level: j.experienceLevel?.replace('_', '-') || j.experienceLevel,
        salary_range: j.salaryRange,
        application_deadline: j.applicationDeadline,
        is_expired: isExpired,
        is_active: j.isActive,
        is_flagged: Boolean(j.isFlagged),
        flag_count: j.flagCount || 0,
        flagged_at: j.flaggedAt || null,
        reports: (j.reports || []).slice(-3).map((r) => ({
          reason: r.reason,
          details: r.details || '',
          created_at: r.createdAt,
        })),
        required_skills: (j.requiredSkills || []).map((s) => s.name || s),
        applications_count: countsMap[j._id.toString()] || 0,
        created_at: j.createdAt,
      };
    });

    const summary = {
      active_count: formatted.filter((j) => j.is_active).length,
      inactive_count: formatted.filter((j) => !j.is_active).length,
      expired_count: formatted.filter((j) => j.is_expired && j.is_active).length,
      flagged_count: formatted.filter((j) => j.is_flagged).length,
    };

    if (status === 'active') formatted = formatted.filter((j) => j.is_active);
    else if (status === 'inactive') formatted = formatted.filter((j) => !j.is_active);
    else if (status === 'expired') formatted = formatted.filter((j) => j.is_expired);
    else if (status === 'flagged') formatted = formatted.filter((j) => j.is_flagged);

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      formatted = formatted.filter(
        (j) =>
          (j.title || '').toLowerCase().includes(q) ||
          (j.company_name || '').toLowerCase().includes(q) ||
          (j.location || '').toLowerCase().includes(q) ||
          (j.required_skills || []).some((s) => String(s).toLowerCase().includes(q))
      );
    }

    if (sort === 'oldest') {
      formatted.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    } else if (sort === 'most_applications') {
      formatted.sort((a, b) => b.applications_count - a.applications_count);
    } else if (sort === 'most_flagged') {
      formatted.sort((a, b) => b.flag_count - a.flag_count || new Date(b.created_at) - new Date(a.created_at));
    }

    if (!hasPagination) {
      return res.status(200).json(formatted);
    }

    return res
      .status(200)
      .json(buildPaginatedResponse(formatted, { hasPagination, page, limit }, { summary }));
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/jobs/:id
const deleteAdminJob = async (req, res, next) => {
  try {
    const job = await Job.findByIdAndDelete(req.params.id);
    if (!job) return res.status(404).json({ detail: 'Job not found.' });

    await Promise.all([
      Application.deleteMany({ job: job._id }),
      MatchResult.deleteMany({ job: job._id }),
    ]);

    await recordAdminAction({
      req,
      action: 'job_delete',
      targetType: 'job',
      targetId: job._id.toString(),
      targetLabel: job.title,
      details: `Deleted listing for ${job.companyName}`,
    });

    return res.status(200).json({ message: `Deleted job posting '${job.title}'.` });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/applications — inspect all platform applications
const listAdminApplications = async (req, res, next) => {
  try {
    const query = req.query || {};
    const { hasPagination, page, limit, dateRange } = parseListQuery(query);
    const { status, search, sort } = query;

    const filter = {};
    if (status && status !== 'All') {
      filter.status = status;
    }
    if (dateRange) {
      filter.appliedAt = dateRange;
    }

    const sortDir = sort === 'oldest' ? 1 : -1;
    const apps = await Application.find(filter)
      .sort({ appliedAt: sortDir })
      .populate({
        path: 'studentProfile',
        populate: { path: 'user' },
      })
      .populate('job');

    const q = (search || '').trim().toLowerCase();
    const formatted = apps
      .map((a) => ({
        id: a._id.toString(),
        status: a.status?.replace('_', ' ') || a.status,
        status_note: a.statusNote || '',
        applied_at: a.appliedAt,
        status_updated_at: a.statusUpdatedAt || null,
        student_name: a.studentProfile?.fullName || a.studentProfile?.user?.username || 'Candidate',
        student_email: a.studentProfile?.user?.email || '',
        college: a.studentProfile?.college || '',
        job_id: a.job?._id?.toString() || '',
        job_title: a.job?.title || 'Deleted Role',
        company_name: a.job?.companyName || '',
      }))
      .filter((item) => {
        if (!q) return true;
        return (
          item.student_name.toLowerCase().includes(q) ||
          item.student_email.toLowerCase().includes(q) ||
          item.job_title.toLowerCase().includes(q) ||
          item.company_name.toLowerCase().includes(q)
        );
      });

    if (!hasPagination) {
      return res.status(200).json(formatted);
    }
    return res.status(200).json(buildPaginatedResponse(formatted, { hasPagination, page, limit }));
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/skills — skill catalog with supply-vs-demand & gap insights
const listAdminSkills = async (req, res, next) => {
  try {
    const query = req.query || {};
    const { hasPagination, page, limit } = parseListQuery(query);
    const { category, search, sort } = query;

    const [skills, studentUsage, jobUsage] = await Promise.all([
      Skill.find().sort({ name: 1 }),
      StudentSkill.aggregate([{ $group: { _id: '$skill', count: { $sum: 1 } } }]),
      Job.aggregate([
        { $unwind: '$requiredSkills' },
        { $group: { _id: '$requiredSkills', count: { $sum: 1 } } },
      ]),
    ]);

    const studentMap = new Map(studentUsage.map((s) => [s._id?.toString(), s.count]));
    const jobMap = new Map(jobUsage.map((j) => [j._id?.toString(), j.count]));

    let mapped = skills.map((s) => {
      const idStr = s._id.toString();
      const studentsCount = studentMap.get(idStr) || 0;
      const jobsCount = jobMap.get(idStr) || 0;
      return {
        id: idStr,
        name: s.name,
        category: s.category || 'General',
        students_count: studentsCount,
        jobs_count: jobsCount,
        gap_score: jobsCount - studentsCount,
        created_at: s.createdAt,
      };
    });

    const analytics = {
      total_skills: mapped.length,
      unused_skills_count: mapped.filter((s) => s.students_count === 0 && s.jobs_count === 0).length,
      top_demanded: [...mapped].sort((a, b) => b.jobs_count - a.jobs_count).slice(0, 5),
      top_gaps: [...mapped]
        .filter((s) => s.jobs_count > 0)
        .sort((a, b) => b.gap_score - a.gap_score || b.jobs_count - a.jobs_count)
        .slice(0, 5),
    };

    if (category && category !== 'All') {
      mapped = mapped.filter((s) => s.category === category);
    }
    const q = (search || '').trim().toLowerCase();
    if (q) {
      mapped = mapped.filter(
        (s) => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
      );
    }

    if (sort === 'most_demanded') {
      mapped.sort((a, b) => b.jobs_count - a.jobs_count || a.name.localeCompare(b.name));
    } else if (sort === 'biggest_gap') {
      mapped.sort((a, b) => b.gap_score - a.gap_score || b.jobs_count - a.jobs_count);
    } else if (sort === 'most_students') {
      mapped.sort((a, b) => b.students_count - a.students_count || a.name.localeCompare(b.name));
    }

    if (!hasPagination) {
      return res.status(200).json(mapped);
    }

    return res
      .status(200)
      .json(buildPaginatedResponse(mapped, { hasPagination, page, limit }, { analytics }));
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/skills
const createAdminSkill = async (req, res, next) => {
  try {
    const rawName = (req.body.name || '').trim();
    const rawCategory = (req.body.category || 'General').trim() || 'General';
    if (!rawName) {
      return res.status(400).json({ detail: 'Skill name is required.' });
    }

    const escaped = rawName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existing = await Skill.findOne({ name: new RegExp(`^${escaped}$`, 'i') });
    if (existing) {
      return res.status(400).json({ detail: `Skill '${existing.name}' already exists.` });
    }

    const skill = await Skill.create({ name: rawName, category: rawCategory });

    await recordAdminAction({
      req,
      action: 'skill_create',
      targetType: 'skill',
      targetId: skill._id.toString(),
      targetLabel: skill.name,
      details: `Category: ${skill.category}`,
    });

    return res.status(201).json({
      id: skill._id.toString(),
      name: skill.name,
      category: skill.category,
      students_count: 0,
      jobs_count: 0,
      gap_score: 0,
      created_at: skill.createdAt,
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/admin/skills/:id
const updateAdminSkill = async (req, res, next) => {
  try {
    const skill = await Skill.findById(req.params.id);
    if (!skill) return res.status(404).json({ detail: 'Skill not found.' });

    const rawName = req.body.name !== undefined ? String(req.body.name).trim() : skill.name;
    const rawCategory =
      req.body.category !== undefined ? String(req.body.category).trim() || 'General' : skill.category;

    if (!rawName) {
      return res.status(400).json({ detail: 'Skill name cannot be empty.' });
    }

    if (rawName.toLowerCase() !== skill.name.toLowerCase()) {
      const escaped = rawName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const duplicate = await Skill.findOne({
        _id: { $ne: skill._id },
        name: new RegExp(`^${escaped}$`, 'i'),
      });
      if (duplicate) {
        return res.status(400).json({ detail: `Skill '${duplicate.name}' already exists.` });
      }
    }

    const oldName = skill.name;
    skill.name = rawName;
    skill.category = rawCategory;
    await skill.save();

    const [studentsCount, jobsCount] = await Promise.all([
      StudentSkill.countDocuments({ skill: skill._id }),
      Job.countDocuments({ requiredSkills: skill._id }),
    ]);

    await recordAdminAction({
      req,
      action: 'skill_update',
      targetType: 'skill',
      targetId: skill._id.toString(),
      targetLabel: skill.name,
      details: `${oldName} -> ${skill.name} (${skill.category})`,
    });

    return res.status(200).json({
      id: skill._id.toString(),
      name: skill.name,
      category: skill.category,
      students_count: studentsCount,
      jobs_count: jobsCount,
      gap_score: jobsCount - studentsCount,
      created_at: skill.createdAt,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/skills/:id
const deleteAdminSkill = async (req, res, next) => {
  try {
    const skill = await Skill.findByIdAndDelete(req.params.id);
    if (!skill) return res.status(404).json({ detail: 'Skill not found.' });

    await Promise.all([
      StudentSkill.deleteMany({ skill: skill._id }),
      Job.updateMany({ requiredSkills: skill._id }, { $pull: { requiredSkills: skill._id } }),
    ]);

    await recordAdminAction({
      req,
      action: 'skill_delete',
      targetType: 'skill',
      targetId: skill._id.toString(),
      targetLabel: skill.name,
      details: `Removed skill "${skill.name}" from catalog`,
    });

    return res.status(200).json({ message: `Deleted skill '${skill.name}'.` });
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/announcements — broadcast notification to platform users
const sendAnnouncement = async (req, res, next) => {
  try {
    const title = (req.body.title || '').trim();
    const message = (req.body.message || '').trim();
    const targetRole = (req.body.target_role || 'all').trim();
    const linkUrl = typeof req.body.link_url === 'string' ? req.body.link_url.trim() : '';

    if (!title || !message) {
      return res.status(400).json({ detail: 'Announcement title and message are required.' });
    }
    if (!['all', 'student', 'recruiter'].includes(targetRole)) {
      return res.status(400).json({ detail: 'target_role must be all, student, or recruiter.' });
    }

    const userFilter = { isActive: true };
    if (targetRole === 'all') {
      userFilter.role = { $in: ['student', 'recruiter'] };
    } else {
      userFilter.role = targetRole;
    }

    const recipients = await User.find(userFilter).select('_id');
    if (recipients.length === 0) {
      return res.status(200).json({
        message: 'No active recipients matched the selected audience.',
        sent_count: 0,
      });
    }

    const broadcastKey = `announcement:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
    const docs = recipients.map((u) => ({
      user: u._id,
      type: 'general',
      title,
      message,
      icon: 'bell',
      linkUrl,
      eventKey: `${broadcastKey}:${u._id.toString()}`,
    }));

    await Notification.insertMany(docs, { ordered: false });

    await recordAdminAction({
      req,
      action: 'announcement_send',
      targetType: 'announcement',
      targetLabel: title,
      details: `Sent to ${recipients.length} ${targetRole} account(s)`,
    });

    return res.status(201).json({
      message: `Announcement sent to ${recipients.length} ${recipients.length === 1 ? 'account' : 'accounts'}.`,
      sent_count: recipients.length,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/report — downloadable platform summary PDF
const downloadPlatformReport = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalStudents,
      totalRecruiters,
      totalJobs,
      activeJobs,
      totalApplications,
      totalResumes,
      totalSkills,
      statusGroups,
    ] = await Promise.all([
      User.countDocuments(),
      StudentProfile.countDocuments(),
      RecruiterProfile.countDocuments(),
      Job.countDocuments(),
      Job.countDocuments({ isActive: true }),
      Application.countDocuments(),
      Resume.countDocuments(),
      Skill.countDocuments(),
      Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    const lines = [
      { text: 'SKILLBRIDGE PLATFORM SUMMARY REPORT', size: 15, bold: true },
      { text: `Generated: ${new Date().toUTCString()}`, size: 10 },
      { text: '' },
      { text: 'PLATFORM OVERVIEW', size: 12, bold: true },
      { text: `Total Accounts: ${totalUsers} (${totalStudents} Students, ${totalRecruiters} Recruiters)`, size: 11 },
      { text: `Job Postings: ${totalJobs} total (${activeJobs} active, ${Math.max(0, totalJobs - activeJobs)} inactive)`, size: 11 },
      { text: `Total Applications: ${totalApplications}`, size: 11 },
      { text: `Resumes Parsed: ${totalResumes}`, size: 11 },
      { text: `Catalog Skills: ${totalSkills}`, size: 11 },
      { text: '' },
      { text: 'APPLICATION STATUS BREAKDOWN', size: 12, bold: true },
    ];

    for (const g of statusGroups) {
      const label = g._id?.replace('_', ' ') || g._id || 'Applied';
      for (const wrapped of wrapPdfText(`- ${label}: ${g.count}`, 88)) {
        lines.push({ text: wrapped, size: 11 });
      }
    }

    const pdfBuffer = createTextPdf(lines);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="SkillBridge_Platform_Report.pdf"');
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.status(200).send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDashboard,
  listUsers,
  toggleJobActive,
  toggleUserActive,
  updateUserRole,
  deleteUser,
  listAdminJobs,
  deleteAdminJob,
  listAdminApplications,
  listAdminSkills,
  createAdminSkill,
  updateAdminSkill,
  deleteAdminSkill,
  sendAnnouncement,
  downloadPlatformReport,
};
