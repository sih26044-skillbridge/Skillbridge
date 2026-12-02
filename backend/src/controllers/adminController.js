/**
 * Admin Controller — dashboard statistics, user moderation, job moderation, skills CRUD, announcements, PDF report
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

// GET /api/admin/dashboard
const getDashboard = async (req, res, next) => {
  try {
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
    const { role } = req.query;
    const filter = role ? { role } : {};
    const users = await User.find(filter).sort({ dateJoined: -1 });

    const userIds = users.map((u) => u._id);
    const [studentProfiles, recruiterProfiles] = await Promise.all([
      StudentProfile.find({ user: { $in: userIds } }),
      RecruiterProfile.find({ user: { $in: userIds } }),
    ]);

    const sMap = {};
    for (const sp of studentProfiles) sMap[sp.user.toString()] = sp;

    const rMap = {};
    for (const rp of recruiterProfiles) rMap[rp.user.toString()] = rp;

    return res.status(200).json(
      users.map((u) => {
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
              location: rp.location,
              company_website: rp.companyWebsite,
            }
            : null,
        };
      })
    );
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

    const [studentProfile, recruiterProfile] = await Promise.all([
      StudentProfile.findOne({ user: user._id }),
      RecruiterProfile.findOne({ user: user._id }),
    ]);

    const cleanupTasks = [
      Notification.deleteMany({ user: user._id }),
      Feedback.deleteMany({ user: user._id }),
      Roadmap.deleteMany({ user: user._id }),
    ];

    if (studentProfile) {
      cleanupTasks.push(
        Application.deleteMany({ studentProfile: studentProfile._id }),
        StudentSkill.deleteMany({ studentProfile: studentProfile._id }),
        Resume.deleteMany({ studentProfile: studentProfile._id }),
        MatchResult.deleteMany({ studentProfile: studentProfile._id }),
        StudentProfile.deleteOne({ _id: studentProfile._id })
      );
    }

    if (recruiterProfile) {
      const recruiterJobs = await Job.find({ recruiter: recruiterProfile._id }).select('_id');
      const jobIds = recruiterJobs.map((j) => j._id);
      if (jobIds.length > 0) {
        cleanupTasks.push(
          Application.deleteMany({ job: { $in: jobIds } }),
          MatchResult.deleteMany({ job: { $in: jobIds } }),
          Job.deleteMany({ _id: { $in: jobIds } })
        );
      }
      cleanupTasks.push(RecruiterProfile.deleteOne({ _id: recruiterProfile._id }));
    }

    await Promise.all(cleanupTasks);
    await User.deleteOne({ _id: user._id });

    return res.status(200).json({ message: `Deleted user '${user.username}'.` });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/jobs — all active + inactive job postings for moderation
const listAdminJobs = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status === 'active') filter.isActive = true;
    else if (status === 'inactive') filter.isActive = false;

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { companyName: regex }, { location: regex }];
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

    return res.status(200).json(
      jobs.map((j) => ({
        id: j._id.toString(),
        title: j.title,
        company_name: j.companyName,
        recruiter_company: j.recruiter?.companyName || null,
        location: j.location,
        job_type: j.jobType?.replace('_', '-') || j.jobType,
        experience_level: j.experienceLevel?.replace('_', '-') || j.experienceLevel,
        salary_range: j.salaryRange,
        is_active: j.isActive,
        required_skills: (j.requiredSkills || []).map((s) => s.name || s),
        applications_count: countsMap[j._id.toString()] || 0,
        created_at: j.createdAt,
      }))
    );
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

    return res.status(200).json({ message: `Deleted job posting '${job.title}'.` });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/applications — inspect all platform applications
const listAdminApplications = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status && status !== 'All') {
      filter.status = status;
    }

    const apps = await Application.find(filter)
      .sort({ appliedAt: -1 })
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

    return res.status(200).json(formatted);
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/skills — skill catalog with usage stats
const listAdminSkills = async (req, res, next) => {
  try {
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

    return res.status(200).json(
      skills.map((s) => {
        const idStr = s._id.toString();
        return {
          id: idStr,
          name: s.name,
          category: s.category || 'General',
          students_count: studentMap.get(idStr) || 0,
          jobs_count: jobMap.get(idStr) || 0,
          created_at: s.createdAt,
        };
      })
    );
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
    return res.status(201).json({
      id: skill._id.toString(),
      name: skill.name,
      category: skill.category,
      students_count: 0,
      jobs_count: 0,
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

    skill.name = rawName;
    skill.category = rawCategory;
    await skill.save();

    const [studentsCount, jobsCount] = await Promise.all([
      StudentSkill.countDocuments({ skill: skill._id }),
      Job.countDocuments({ requiredSkills: skill._id }),
    ]);

    return res.status(200).json({
      id: skill._id.toString(),
      name: skill.name,
      category: skill.category,
      students_count: studentsCount,
      jobs_count: jobsCount,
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
