/**
 * Admin Controller — dashboard statistics, user list, job toggle (Mongoose version)
 */

const { User, StudentProfile, RecruiterProfile, Job, Application, Resume, Skill } = require('../models');

// GET /api/admin/dashboard
const getDashboard = async (req, res, next) => {
  try {
    const [
      totalStudents, totalRecruiters, totalJobs, activeJobs,
      totalApplications, totalResumes, totalSkills,
      appStatusGroups, recentUsers, recentJobs, recentApplications,
    ] = await Promise.all([
      StudentProfile.countDocuments(),
      RecruiterProfile.countDocuments(),
      Job.countDocuments(),
      Job.countDocuments({ isActive: true }),
      Application.countDocuments(),
      Resume.countDocuments(),
      Skill.countDocuments(),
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
        total_students: totalStudents,
        total_recruiters: totalRecruiters,
        total_jobs: totalJobs,
        active_jobs: activeJobs,
        total_applications: totalApplications,
        total_resumes: totalResumes,
        total_skills: totalSkills,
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

module.exports = { getDashboard, listUsers, toggleJobActive };
