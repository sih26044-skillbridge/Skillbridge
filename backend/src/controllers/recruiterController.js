/**
 * Recruiter Controller — profile management, own job listings (Mongoose version)
 */

const { RecruiterProfile, Job, Application } = require('../models');

function formatProfile(p, activeJobsCount = 0) {
  return {
    id: p._id.toString(),
    username: p.user?.username,
    email: p.user?.email,
    company_name: p.companyName,
    company_logo_url: p.companyLogo
      ? `/media/company-logos/${encodeURIComponent(p.companyLogo)}`
      : null,
    company_website: p.companyWebsite,
    company_description: p.companyDescription,
    location: p.location,
    contact_email: p.contactEmail,
    contact_phone: p.contactPhone,
    active_jobs_count: activeJobsCount,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  };
}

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

// GET /api/recruiter/profile
const getProfile = async (req, res, next) => {
  try {
    let profile = await RecruiterProfile.findOne({ user: req.user._id }).populate('user');

    if (!profile) {
      profile = await RecruiterProfile.create({
        user: req.user._id,
        companyName: `${req.user.username} Organization`,
      });
      profile = await profile.populate('user');
    }

    const activeJobsCount = await Job.countDocuments({ recruiter: profile._id, isActive: true });
    return res.status(200).json(formatProfile(profile, activeJobsCount));
  } catch (err) {
    next(err);
  }
};

// PUT /api/recruiter/profile
const updateProfile = async (req, res, next) => {
  try {
    let profile = await RecruiterProfile.findOne({ user: req.user._id }).populate('user');
    if (!profile) {
      profile = await RecruiterProfile.create({
        user: req.user._id,
        companyName: `${req.user.username} Organization`,
      });
      profile = await profile.populate('user');
    }

    const { company_name, company_website, company_description, location, contact_email, contact_phone } = req.body;

    if (company_name !== undefined) {
      if (typeof company_name !== 'string' || !company_name.trim()) {
        return res.status(400).json({ detail: 'Company name cannot be empty.' });
      }
      profile.companyName = company_name.trim();
    }
    if (company_website !== undefined) profile.companyWebsite = company_website;
    if (company_description !== undefined) profile.companyDescription = company_description;
    if (location !== undefined) profile.location = location;
    if (contact_email !== undefined) profile.contactEmail = contact_email;
    if (contact_phone !== undefined) profile.contactPhone = contact_phone;

    await profile.save();

    const activeJobsCount = await Job.countDocuments({ recruiter: profile._id, isActive: true });
    return res.status(200).json(formatProfile(profile, activeJobsCount));
  } catch (err) {
    next(err);
  }
};

const uploadCompanyLogo = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ detail: 'Choose a company logo to upload.' });
    }

    let profile = await RecruiterProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = await RecruiterProfile.create({
        user: req.user._id,
        companyName: `${req.user.username} Organization`,
      });
    }

    profile.companyLogo = req.file.filename;
    await profile.save();

    return res.status(200).json({
      message: 'Company logo updated.',
      company_logo_url: `/media/company-logos/${encodeURIComponent(profile.companyLogo)}`,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/recruiter/jobs
const getRecruiterJobs = async (req, res, next) => {
  try {
    const profile = await RecruiterProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(200).json([]);
    }

    const jobs = await Job.find({ recruiter: profile._id })
      .populate('requiredSkills')
      .populate('recruiter')
      .sort({ createdAt: -1 });

    const jobIds = jobs.map((j) => j._id);
    const appCounts = await Application.aggregate([
      { $match: { job: { $in: jobIds }, status: { $ne: 'Withdrawn' } } },
      { $group: { _id: '$job', count: { $sum: 1 } } },
    ]);
    const countsMap = {};
    for (const item of appCounts) {
      countsMap[item._id.toString()] = item.count;
    }

    return res.status(200).json(
      jobs.map((j) => formatJob(j, countsMap[j._id.toString()] || 0))
    );
  } catch (err) {
    next(err);
  }
};

module.exports = { getProfile, updateProfile, uploadCompanyLogo, getRecruiterJobs, formatJob };
