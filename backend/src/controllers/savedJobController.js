const { Application, Job, MatchResult, SavedJob, StudentProfile } = require('../models');

const EXPIRING_SOON_DAYS = 7;

function isValidObjectId(value) {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

function isExpired(job, now) {
  return Boolean(job?.applicationDeadline && new Date(job.applicationDeadline) <= now);
}

function isActive(job, now) {
  return Boolean(job?.isActive && !isExpired(job, now));
}

function getAvailability(job, now) {
  if (!job) return 'deleted';
  if (!job.isActive) return 'inactive';
  if (isExpired(job, now)) return 'expired';
  return 'active';
}

function parsePagination(query) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 20 : Number(query.limit);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    return null;
  }
  return { page, limit };
}

async function findStudentProfile(userId) {
  return StudentProfile.findOne({ user: userId });
}

async function getOrCreateStudentProfile(user) {
  let profile = await findStudentProfile(user._id);
  if (!profile) {
    profile = await StudentProfile.create({ user: user._id, fullName: user.username });
  }
  return profile;
}

function formatSavedJob(savedJob, job, application, matchResult, now) {
  const jobId = savedJob.job.toString();
  return {
    id: savedJob._id.toString(),
    job_id: jobId,
    saved_at: savedJob.savedAt,
    availability: getAvailability(job, now),
    has_applied: Boolean(application),
    application_status: application?.status || null,
    match_score: matchResult?.matchScore ?? null,
    job: job
      ? {
          id: job._id.toString(),
          title: job.title,
          company_name: job.companyName,
          company_logo_url: null,
          description: job.description,
          location: job.location,
          job_type: job.jobType,
          experience_level: job.experienceLevel,
          salary_range: job.salaryRange,
          application_deadline: job.applicationDeadline,
          external_url: job.externalUrl,
          is_active: job.isActive,
          required_skills: (job.requiredSkills || []).map((skill) => skill.name || skill),
        }
      : null,
  };
}

const saveJob = async (req, res, next) => {
  try {
    const { job_id: jobId } = req.body || {};
    if (!isValidObjectId(jobId)) {
      return res.status(400).json({ detail: 'A valid job_id is required.' });
    }

    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ detail: 'Job not found.' });
    if (!job.isActive) {
      return res.status(409).json({ detail: 'Inactive jobs cannot be saved.' });
    }
    if (isExpired(job, new Date())) {
      return res.status(409).json({ detail: 'Expired jobs cannot be saved.' });
    }

    const profile = await getOrCreateStudentProfile(req.user);
    const filter = { studentProfile: profile._id, job: job._id };
    const existing = await SavedJob.findOne(filter);
    if (existing) {
      return res.status(200).json({
        id: existing._id.toString(),
        job_id: job._id.toString(),
        saved: true,
        already_saved: true,
        saved_at: existing.savedAt,
      });
    }

    try {
      const savedJob = await SavedJob.create(filter);
      return res.status(201).json({
        id: savedJob._id.toString(),
        job_id: job._id.toString(),
        saved: true,
        already_saved: false,
        saved_at: savedJob.savedAt,
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      const duplicate = await SavedJob.findOne(filter);
      if (!duplicate) throw error;
      return res.status(200).json({
        id: duplicate._id.toString(),
        job_id: job._id.toString(),
        saved: true,
        already_saved: true,
        saved_at: duplicate.savedAt,
      });
    }
  } catch (err) {
    next(err);
  }
};

const getSavedJobs = async (req, res, next) => {
  try {
    const pagination = parsePagination(req.query);
    if (!pagination) {
      return res.status(400).json({
        detail: 'page must be a positive integer and limit must be between 1 and 100.',
      });
    }

    const profile = await findStudentProfile(req.user._id);
    if (!profile) {
      return res.status(200).json({
        results: [],
        pagination: { page: pagination.page, limit: pagination.limit, total: 0, total_pages: 0 },
      });
    }

    const filter = { studentProfile: profile._id };
    const skip = (pagination.page - 1) * pagination.limit;
    const [savedJobs, total] = await Promise.all([
      SavedJob.find(filter)
        .sort({ savedAt: -1 })
        .skip(skip)
        .limit(pagination.limit),
      SavedJob.countDocuments(filter),
    ]);

    const jobIds = savedJobs.map((savedJob) => savedJob.job);
    const [jobs, applications, matches] = jobIds.length
      ? await Promise.all([
          Job.find({ _id: { $in: jobIds } }).populate('requiredSkills').populate('recruiter'),
          Application.find({ studentProfile: profile._id, job: { $in: jobIds } }).select('job status'),
          MatchResult.find({ studentProfile: profile._id, job: { $in: jobIds } }).select('job matchScore'),
        ])
      : [[], [], []];

    const jobsById = new Map(jobs.map((job) => [job._id.toString(), job]));
    const applicationsByJob = new Map(applications.map((application) => [
      application.job.toString(),
      application,
    ]));
    const matchesByJob = new Map(matches.map((match) => [match.job.toString(), match]));
    const now = new Date();

    return res.status(200).json({
      results: savedJobs.map((savedJob) => {
        const jobId = savedJob.job.toString();
        return formatSavedJob(
          savedJob,
          jobsById.get(jobId),
          applicationsByJob.get(jobId),
          matchesByJob.get(jobId),
          now
        );
      }),
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        total_pages: Math.ceil(total / pagination.limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

const removeSavedJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    if (!isValidObjectId(jobId)) {
      return res.status(400).json({ detail: 'A valid job id is required.' });
    }

    const profile = await findStudentProfile(req.user._id);
    if (!profile) return res.status(404).json({ detail: 'Saved job not found.' });

    const savedJob = await SavedJob.findOneAndDelete({ studentProfile: profile._id, job: jobId });
    if (!savedJob) return res.status(404).json({ detail: 'Saved job not found.' });
    return res.status(200).json({ job_id: jobId, saved: false });
  } catch (err) {
    next(err);
  }
};

const checkSavedJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    if (!isValidObjectId(jobId)) {
      return res.status(400).json({ detail: 'A valid job id is required.' });
    }

    const profile = await findStudentProfile(req.user._id);
    const isSaved = profile
      ? Boolean(await SavedJob.exists({ studentProfile: profile._id, job: jobId }))
      : false;
    return res.status(200).json({ job_id: jobId, is_saved: isSaved });
  } catch (err) {
    next(err);
  }
};

const getSavedJobStats = async (req, res, next) => {
  try {
    const profile = await findStudentProfile(req.user._id);
    if (!profile) {
      return res.status(200).json({
        total_saved: 0,
        active: 0,
        already_applied: 0,
        expiring_soon: 0,
      });
    }

    const savedJobs = await SavedJob.find({ studentProfile: profile._id });
    const jobIds = savedJobs.map((savedJob) => savedJob.job);
    const [jobs, applications] = jobIds.length
      ? await Promise.all([
          Job.find({ _id: { $in: jobIds } }),
          Application.find({ studentProfile: profile._id, job: { $in: jobIds } }).select('job'),
        ])
      : [[], []];
    const jobsById = new Map(jobs.map((job) => [job._id.toString(), job]));
    const appliedIds = new Set(applications.map((application) => application.job.toString()));
    const now = new Date();
    const deadlineLimit = new Date(now.getTime() + EXPIRING_SOON_DAYS * 24 * 60 * 60 * 1000);
    const activeSavedJobs = savedJobs.filter((savedJob) =>
      isActive(jobsById.get(savedJob.job.toString()), now)
    );
    const expiringSoon = activeSavedJobs.filter((savedJob) => {
      const job = jobsById.get(savedJob.job.toString());
      const deadline = job.applicationDeadline && new Date(job.applicationDeadline);
      return deadline && deadline > now && deadline <= deadlineLimit;
    }).length;

    return res.status(200).json({
      total_saved: savedJobs.length,
      active: activeSavedJobs.length,
      already_applied: savedJobs.filter((savedJob) => appliedIds.has(savedJob.job.toString())).length,
      expiring_soon: expiringSoon,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  saveJob,
  getSavedJobs,
  removeSavedJob,
  checkSavedJob,
  getSavedJobStats,
};
