/**
 * Recommendation Controller — skill-based job recommendations for authenticated student (Mongoose version)
 */

const { StudentProfile, Application, StudentSkill } = require('../models');
const { computeAndSaveRecommendations } = require('../services/matcher');

function formatJob(job, applicationsCount = 0) {
  return {
    id: job._id.toString(),
    title: job.title,
    company_name: job.companyName,
    recruiter_company: job.recruiter?.companyName || null,
    description: job.description,
    location: job.location,
    job_type: job.jobType?.replace('_', '-') || job.jobType,
    experience_level: job.experienceLevel?.replace('_', '-') || job.experienceLevel,
    salary_range: job.salaryRange,
    application_deadline: job.applicationDeadline,
    external_url: job.externalUrl,
    is_active: job.isActive,
    required_skills: (job.requiredSkills || []).map((s) => s.name || s),
    applications_count: applicationsCount,
    created_at: job.createdAt,
    updated_at: job.updatedAt,
  };
}

// GET /api/recommendations
const getRecommendations = async (req, res, next) => {
  try {
    let profile = await StudentProfile.findOne({ user: req.user._id });

    if (!profile) {
      profile = await StudentProfile.create({
        user: req.user._id,
        fullName: req.user.username,
      });
    }

    // Compute live recommendations
    const rawRecs = await computeAndSaveRecommendations(profile._id);

    // Get student's applied job IDs
    const applications = await Application.find({ studentProfile: profile._id }).select('job');
    const appliedJobIds = new Set(applications.map((a) => a.job.toString()));

    const studentSkillsCount = await StudentSkill.countDocuments({ studentProfile: profile._id });

    // Collect job IDs to count applications
    const jobIds = rawRecs.map((r) => r.job._id);
    const appCounts = await Application.aggregate([
      { $match: { job: { $in: jobIds }, status: { $ne: 'Withdrawn' } } },
      { $group: { _id: '$job', count: { $sum: 1 } } },
    ]);
    const countsMap = {};
    for (const c of appCounts) countsMap[c._id.toString()] = c.count;

    const results = rawRecs.map((item) => {
      const jobIdStr = item.job._id.toString();
      const jobData = formatJob(item.job, countsMap[jobIdStr] || 0);
      jobData.has_applied = appliedJobIds.has(jobIdStr);
      return {
        job: jobData,
        match_score: item.match_score,
        matched_skills: item.matched_skills,
        missing_skills: item.missing_skills,
        total_required: item.total_required,
      };
    });

    return res.status(200).json({
      total_recommendations: results.length,
      student_skills_count: studentSkillsCount,
      recommendations: results,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getRecommendations };
