/**
 * Recruiter Controller — profile management, own job listings, cross-job applicants, analytics (Mongoose version)
 */

const path = require('path');
const {
  RecruiterProfile,
  Job,
  Application,
  StudentSkill,
  Resume,
  MatchResult,
} = require('../models');
const { calculateMatch } = require('../services/matcher');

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
    verification_status: p.verificationStatus || 'pending',
    verification_note: p.verificationNote || '',
    verified_at: p.verifiedAt || null,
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

const ALL_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Withdrawn',
];

// GET /api/recruiter/applications — all applicants across all jobs owned by the recruiter
const getAllRecruiterApplicants = async (req, res, next) => {
  try {
    const profile = await RecruiterProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(200).json({ jobs: [], applicants: [] });
    }

    const jobs = await Job.find({ recruiter: profile._id })
      .populate('requiredSkills')
      .sort({ createdAt: -1 });

    if (jobs.length === 0) {
      return res.status(200).json({ jobs: [], applicants: [] });
    }

    const jobMap = new Map();
    const jobIds = [];
    for (const job of jobs) {
      jobIds.push(job._id);
      jobMap.set(job._id.toString(), job);
    }

    const applications = await Application.find({ job: { $in: jobIds } })
      .populate({
        path: 'studentProfile',
        populate: { path: 'user' },
      })
      .sort({ appliedAt: -1 });

    const studentProfileIds = [
      ...new Set(applications.map((a) => a.studentProfile?._id?.toString()).filter(Boolean)),
    ];

    const [allSkills, allResumes, allMatches] = await Promise.all([
      StudentSkill.find({ studentProfile: { $in: studentProfileIds } }).populate('skill'),
      Resume.find({ studentProfile: { $in: studentProfileIds } }).sort({ uploadedAt: -1 }),
      MatchResult.find({ studentProfile: { $in: studentProfileIds }, job: { $in: jobIds } }),
    ]);

    const skillsByStudent = new Map();
    for (const ss of allSkills) {
      const key = ss.studentProfile.toString();
      if (!skillsByStudent.has(key)) skillsByStudent.set(key, []);
      skillsByStudent.get(key).push(ss);
    }

    const latestResumeByStudent = new Map();
    for (const r of allResumes) {
      const key = r.studentProfile.toString();
      if (!latestResumeByStudent.has(key)) latestResumeByStudent.set(key, r);
    }

    const matchByPair = new Map();
    for (const m of allMatches) {
      matchByPair.set(`${m.studentProfile.toString()}:${m.job.toString()}`, m);
    }

    const formatted = applications.map((app) => {
      const jobIdStr = app.job?.toString() || '';
      const job = jobMap.get(jobIdStr);
      const sp = app.studentProfile;
      const spId = sp?._id?.toString();
      const studentSkills = spId ? skillsByStudent.get(spId) || [] : [];
      const latestResume = spId ? latestResumeByStudent.get(spId) || null : null;
      const jobRequiredSkills = (job?.requiredSkills || []).map((s) => s.name || s).filter(Boolean);
      const studentSkillNames = studentSkills.map((ss) => ss.skill?.name).filter(Boolean);
      const cachedMatch = spId ? matchByPair.get(`${spId}:${jobIdStr}`) : null;

      const matchAnalysis =
        jobRequiredSkills.length > 0
          ? calculateMatch(studentSkillNames, jobRequiredSkills)
          : cachedMatch
            ? {
                match_score: cachedMatch.matchScore,
                matched_skills: cachedMatch.matchedSkills || [],
                missing_skills: cachedMatch.missingSkills || [],
                total_required:
                  (cachedMatch.matchedSkills?.length || 0) + (cachedMatch.missingSkills?.length || 0),
              }
            : null;

      const iv = app.interviewDetails;
      const hasInterview = iv && (iv.scheduledAt || iv.mode || iv.meetingLink || iv.location);

      return {
        id: app._id.toString(),
        job_id: jobIdStr,
        job_title: job?.title || 'Role',
        company_name: job?.companyName || profile.companyName,
        job_type: job?.jobType?.replace('_', '-') || '',
        location: job?.location || '',
        status: app.status?.replace('_', ' ') || app.status,
        status_note: app.statusNote || '',
        status_updated_at: app.statusUpdatedAt || null,
        interview_details: hasInterview
          ? {
              scheduled_at: iv.scheduledAt || null,
              mode: iv.mode || '',
              meeting_link: iv.meetingLink || '',
              location: iv.location || '',
            }
          : null,
        withdrawal_reason: app.withdrawalReason || null,
        withdrawal_details: app.withdrawalDetails || '',
        withdrawn_at: app.withdrawnAt || null,
        cover_letter: app.coverLetter,
        applied_at: app.appliedAt,
        updated_at: app.updatedAt,
        student_details: sp
          ? {
              id: spId,
              username: sp.user?.username || null,
              full_name: sp.fullName,
              email: sp.user?.email || null,
              college: sp.college,
              degree: sp.degree,
              graduation_year: sp.graduationYear,
              location: sp.location,
              preferred_role: sp.preferredRole,
              bio: sp.bio,
              skills: studentSkillNames,
              latest_resume: latestResume
                ? {
                    id: latestResume._id.toString(),
                    file_name: latestResume.fileName,
                    file_url: latestResume.filePath
                      ? `/media/resumes/${path.basename(latestResume.filePath)}`
                      : null,
                    uploaded_at: latestResume.uploadedAt,
                  }
                : null,
            }
          : null,
        match_score: matchAnalysis ? matchAnalysis.match_score : null,
        matched_skills: matchAnalysis ? matchAnalysis.matched_skills : [],
        missing_skills: matchAnalysis ? matchAnalysis.missing_skills : [],
        total_required: matchAnalysis ? matchAnalysis.total_required : 0,
      };
    });

    return res.status(200).json({
      jobs: jobs.map((j) => ({
        id: j._id.toString(),
        title: j.title,
        is_active: j.isActive,
      })),
      applicants: formatted,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/recruiter/analytics — hiring pipeline breakdown & average candidate match
const getRecruiterAnalytics = async (req, res, next) => {
  try {
    const profile = await RecruiterProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(200).json({
        summary: {
          total_jobs: 0,
          active_jobs: 0,
          paused_jobs: 0,
          total_applications: 0,
          shortlisted_or_further: 0,
          selected_count: 0,
          average_match_score: null,
        },
        status_breakdown: ALL_STATUSES.map((s) => ({ status: s, count: 0 })),
        per_job_stats: [],
      });
    }

    const jobs = await Job.find({ recruiter: profile._id })
      .populate('requiredSkills')
      .sort({ createdAt: -1 });
    const jobIds = jobs.map((j) => j._id);

    const applications = jobIds.length
      ? await Application.find({ job: { $in: jobIds } }).select('job studentProfile status')
      : [];

    const studentProfileIds = [
      ...new Set(applications.map((a) => a.studentProfile?.toString()).filter(Boolean)),
    ];
    const studentSkills = studentProfileIds.length
      ? await StudentSkill.find({ studentProfile: { $in: studentProfileIds } }).populate('skill')
      : [];

    const skillNamesByStudent = new Map();
    for (const ss of studentSkills) {
      const key = ss.studentProfile.toString();
      if (!skillNamesByStudent.has(key)) skillNamesByStudent.set(key, []);
      if (ss.skill?.name) skillNamesByStudent.get(key).push(ss.skill.name);
    }

    const statusCounts = Object.fromEntries(ALL_STATUSES.map((s) => [s, 0]));
    const jobById = new Map(jobs.map((j) => [j._id.toString(), j]));
    const perJobMap = new Map(
      jobs.map((j) => [
        j._id.toString(),
        {
          job_id: j._id.toString(),
          title: j.title,
          is_active: j.isActive,
          total_applicants: 0,
          shortlisted: 0,
          interview_scheduled: 0,
          selected: 0,
          rejected: 0,
          withdrawn: 0,
          match_sum: 0,
          match_count: 0,
        },
      ])
    );

    let overallMatchSum = 0;
    let overallMatchCount = 0;

    for (const app of applications) {
      const normalizedStatus = app.status?.replace('_', ' ') || 'Applied';
      if (statusCounts[normalizedStatus] !== undefined) {
        statusCounts[normalizedStatus] += 1;
      }

      const jId = app.job?.toString() || '';
      const jobEntry = perJobMap.get(jId);
      const jobDoc = jobById.get(jId);
      if (jobEntry) {
        if (normalizedStatus !== 'Withdrawn') {
          jobEntry.total_applicants += 1;
        }
        if (normalizedStatus === 'Shortlisted') jobEntry.shortlisted += 1;
        if (normalizedStatus === 'Interview Scheduled') jobEntry.interview_scheduled += 1;
        if (normalizedStatus === 'Selected') jobEntry.selected += 1;
        if (normalizedStatus === 'Rejected') jobEntry.rejected += 1;
        if (normalizedStatus === 'Withdrawn') jobEntry.withdrawn += 1;

        const requiredNames = (jobDoc?.requiredSkills || []).map((s) => s.name || s).filter(Boolean);
        if (requiredNames.length > 0 && app.studentProfile) {
          const candSkills = skillNamesByStudent.get(app.studentProfile.toString()) || [];
          const { match_score } = calculateMatch(candSkills, requiredNames);
          jobEntry.match_sum += match_score;
          jobEntry.match_count += 1;
          overallMatchSum += match_score;
          overallMatchCount += 1;
        }
      }
    }

    const activeJobsCount = jobs.filter((j) => j.isActive).length;
    const totalNonWithdrawn = applications.filter((a) => a.status !== 'Withdrawn').length;
    const shortlistedOrFurther =
      statusCounts.Shortlisted + statusCounts['Interview Scheduled'] + statusCounts.Selected;

    return res.status(200).json({
      summary: {
        total_jobs: jobs.length,
        active_jobs: activeJobsCount,
        paused_jobs: jobs.length - activeJobsCount,
        total_applications: totalNonWithdrawn,
        shortlisted_or_further: shortlistedOrFurther,
        selected_count: statusCounts.Selected,
        average_match_score:
          overallMatchCount > 0 ? Math.round(overallMatchSum / overallMatchCount) : null,
      },
      status_breakdown: ALL_STATUSES.map((s) => ({ status: s, count: statusCounts[s] })),
      per_job_stats: Array.from(perJobMap.values()).map((entry) => ({
        job_id: entry.job_id,
        title: entry.title,
        is_active: entry.is_active,
        total_applicants: entry.total_applicants,
        shortlisted: entry.shortlisted,
        interview_scheduled: entry.interview_scheduled,
        selected: entry.selected,
        rejected: entry.rejected,
        withdrawn: entry.withdrawn,
        average_match_score:
          entry.match_count > 0 ? Math.round(entry.match_sum / entry.match_count) : null,
      })),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadCompanyLogo,
  getRecruiterJobs,
  getAllRecruiterApplicants,
  getRecruiterAnalytics,
  formatJob,
};
