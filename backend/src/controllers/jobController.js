/**
 * Job Controller — list, create, detail, update, delete, applicant list (Mongoose version)
 */

const path = require('path');
const { createTextPdf } = require('../utils/pdf');
const {
  Job,
  RecruiterProfile,
  StudentProfile,
  StudentSkill,
  Skill,
  Application,
  MatchResult,
  Resume,
  Notification,
} = require('../models');
const { calculateMatch } = require('../services/matcher');
const { createNotification, notifyAdmins } = require('./notificationController');
const { getPlatformSettings, canQueryModel } = require('../utils/adminHelpers');

/** Format RecruiterProfile details safely for job profile popups */
function formatCompanyDetails(recruiter, fallbackCompanyName = null) {
  const hasProfile =
    recruiter &&
    typeof recruiter === 'object' &&
    (recruiter.companyName ||
      recruiter.companyLogo ||
      recruiter.companyWebsite ||
      recruiter.companyDescription ||
      recruiter.location ||
      recruiter.contactEmail ||
      recruiter.contactPhone);

  if (!hasProfile) {
    return fallbackCompanyName
      ? {
        company_name: fallbackCompanyName,
        company_logo_url: null,
        company_website: '',
        company_description: '',
        location: '',
        contact_email: '',
        contact_phone: '',
      }
      : null;
  }

  return {
    company_name: recruiter.companyName || fallbackCompanyName || '',
    company_logo_url: recruiter.companyLogo
      ? `/media/company-logos/${encodeURIComponent(recruiter.companyLogo)}`
      : null,
    company_website: recruiter.companyWebsite || '',
    company_description: recruiter.companyDescription || '',
    location: recruiter.location || '',
    contact_email: recruiter.contactEmail || '',
    contact_phone: recruiter.contactPhone || '',
    verification_status: recruiter.verificationStatus || 'pending',
  };
}

/** Format Job for API responses */
function formatJob(job, applicationsCount = 0) {
  return {
    id: job._id.toString(),
    title: job.title,
    company_name: job.companyName,
    recruiter_company: job.recruiter?.companyName || null,
    recruiter_verified: job.recruiter?.verificationStatus === 'verified',
    company_details: formatCompanyDetails(job.recruiter, job.companyName),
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

function normalizeMatchText(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function getStudyField(degree) {
  return normalizeMatchText(degree)
    .replace(
      /^(?:bachelor|master|doctorate)\s+(?:of\s+)?(?:technology|engineering|science|arts|business administration)?\s*(?:in\s+)?/,
      ''
    )
    .replace(/^(?:b|m)\s+(?:tech|e|sc|com|ba|ca)\s*(?:in\s+)?/, '')
    .trim();
}

async function notifyMatchingStudents(job) {
  if (!job.isActive) return;

  const requiredSkillNames = (job.requiredSkills || [])
    .map((skill) => skill.name)
    .filter(Boolean);
  const jobMatchText = normalizeMatchText(
    [job.title, job.description, ...requiredSkillNames].join(' ')
  );
  const students = await StudentProfile.find({}).populate({
    path: 'user',
    match: { role: 'student', isActive: true },
    select: '_id',
  });
  const activeStudents = students.filter((student) => student.user);
  if (activeStudents.length === 0) return;

  const studentSkillRows = await StudentSkill.find({
    studentProfile: { $in: activeStudents.map((student) => student._id) },
  }).populate('skill');
  const skillsByStudent = new Map();
  for (const row of studentSkillRows) {
    const profileId = row.studentProfile.toString();
    const skillNames = skillsByStudent.get(profileId) || [];
    if (row.skill?.name) skillNames.push(row.skill.name);
    skillsByStudent.set(profileId, skillNames);
  }

  const matchedStudents = activeStudents.filter((student) => {
    const studentSkills = skillsByStudent.get(student._id.toString()) || [];
    const skillsMatch =
      calculateMatch(studentSkills, requiredSkillNames).matched_skills.length > 0;
    const preferredRole = normalizeMatchText(student.preferredRole);
    const studyField = getStudyField(student.degree);
    const roleMatches = preferredRole && jobMatchText.includes(preferredRole);
    const educationMatches = studyField.length >= 3 && jobMatchText.includes(studyField);
    const studentLocation = normalizeMatchText(student.location);
    const jobLocation = normalizeMatchText(job.location);
    const locationMatches =
      studentLocation &&
      jobLocation &&
      (jobLocation.includes(studentLocation) ||
        studentLocation.includes(jobLocation));

    return skillsMatch || roleMatches || educationMatches || locationMatches;
  });

  try {
    await Notification.deleteMany({
      user: { $in: matchedStudents.map((student) => student.user._id) },
      type: 'job_match',
      title: 'New Job Match',
    });
  } catch (err) {
    console.error(`[Job] Failed to remove legacy job-match notifications for ${job._id}:`, err);
  }

  const postedDate = new Date(job.createdAt).toISOString().slice(0, 10);
  const notificationResults = await Promise.allSettled(
    matchedStudents.map((student) =>
      createNotification({
        userId: student.user._id,
        type: 'job_match',
        title: 'New Opportunity',
        message: `New Opportunity! ${job.companyName} has posted a new ${job.title} position. Posted on ${postedDate}.`,
        icon: 'briefcase',
        linkUrl: `/jobs/${job._id.toString()}`,
        eventKey: `job_match:${job._id.toString()}`,
      })
    )
  );
  for (const result of notificationResults) {
    if (result.status === 'rejected') {
      console.error(`[Job] Failed to create a job-match notification for ${job._id}:`, result.reason);
    }
  }
}

async function notifyPublishedJob(job) {
  try {
    await notifyMatchingStudents(job);
  } catch (err) {
    console.error(`[Job] Failed to find matching students for published job ${job._id}:`, err);
  }
}

function escapePdfText(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapPdfText(value, maxLength = 92) {
  const text = escapePdfText(value).replace(/\s+/g, ' ').trim();
  if (!text) return [''];

  const words = text.split(' ');
  const lines = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxLength) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function createSimplePdf(job) {
  const lines = [];

  lines.push({ text: job.title || 'Job Profile', size: 20, bold: true });
  lines.push({ text: job.companyName || 'SkillBridge', size: 13, bold: true });
  lines.push({ text: '' });
  lines.push({ text: 'JOB DETAILS', size: 11, bold: true });
  lines.push({ text: `Location: ${job.location || 'Not specified'}`, size: 11 });
  lines.push({ text: `Job type: ${(job.jobType || 'Not specified').replace('_', '-')}`, size: 11 });
  lines.push({ text: `Experience: ${(job.experienceLevel || 'Not specified').replace('_', '-')}`, size: 11 });
  if (job.salaryRange) lines.push({ text: `Salary: ${job.salaryRange}`, size: 11 });
  if (job.applicationDeadline) {
    lines.push({
      text: `Application deadline: ${new Date(job.applicationDeadline).toLocaleDateString()}`,
      size: 11,
    });
  }
  if (job.externalUrl) lines.push({ text: `External link: ${job.externalUrl}`, size: 11 });

  lines.push({ text: '' });
  lines.push({ text: 'DESCRIPTION', size: 11, bold: true });
  for (const line of wrapPdfText(job.description, 92)) {
    lines.push({ text: line, size: 11 });
  }

  lines.push({ text: '' });
  lines.push({ text: 'REQUIRED SKILLS', size: 11, bold: true });
  const skills = (job.requiredSkills || []).map((skill) => skill.name || skill).filter(Boolean);
  if (skills.length) {
    for (const skill of skills) lines.push({ text: `- ${skill}`, size: 11 });
  } else {
    lines.push({ text: 'No specific skills listed.', size: 11 });
  }

  return createTextPdf(lines);
}

/** Format Application for recruiter applicant view */
function formatApplication(app, studentSkills = [], latestResume = null, matchAnalysis = null) {
  const student = app.studentProfile;
  const iv = app.interviewDetails;
  const hasInterview = iv && (iv.scheduledAt || iv.mode || iv.meetingLink || iv.location);
  return {
    id: app._id.toString(),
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
    student_details: student
      ? {
        id: student._id.toString(),
        username: student.user?.username || null,
        full_name: student.fullName,
        email: student.user?.email || null,
        college: student.college,
        degree: student.degree,
        graduation_year: student.graduationYear,
        location: student.location,
        preferred_role: student.preferredRole,
        bio: student.bio,
        skills: studentSkills.map((ss) => ss.skill?.name || ss.name).filter(Boolean),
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
}

// GET /api/jobs
const listJobs = async (req, res, next) => {
  try {
    const { search, location, job_type, experience_level, skill } = req.query;

    const filter = { isActive: true };

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { companyName: regex }, { description: regex }];
    }
    if (location) {
      filter.location = new RegExp(location.trim(), 'i');
    }
    if (job_type) {
      // Handle both "Full-time" and "Full_time"
      const normalizedType = job_type.replace('_', '-');
      filter.jobType = normalizedType;
    }
    if (experience_level) {
      const normalizedExp = experience_level.replace('_', '-');
      filter.experienceLevel = normalizedExp;
    }
    if (skill) {
      const skillDoc = await Skill.findOne({ name: new RegExp(`^${skill.trim()}$`, 'i') });
      if (skillDoc) {
        filter.requiredSkills = skillDoc._id;
      } else {
        return res.status(200).json([]);
      }
    }

    const jobs = await Job.find(filter)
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

// POST /api/jobs
const createJob = async (req, res, next) => {
  try {
    let profile = await RecruiterProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = await RecruiterProfile.create({
        user: req.user._id,
        companyName: `${req.user.username} Organization`,
      });
    }

    const {
      title, company_name, description, location, job_type,
      experience_level, salary_range, application_deadline,
      external_url, is_active, skills,
    } = req.body;

    if (!title || !description || !location) {
      return res.status(400).json({ detail: 'title, description, and location are required.' });
    }

    const platformSettings = await getPlatformSettings();
    if (platformSettings.requireRecruiterApproval && profile.verificationStatus !== 'verified') {
      return res.status(403).json({
        detail: 'Your company profile must be verified by an administrator before posting jobs.',
      });
    }
    if (
      platformSettings.maxActiveJobsPerRecruiter > 0 &&
      (is_active === undefined || Boolean(is_active)) &&
      canQueryModel(Job, 'countDocuments')
    ) {
      const activeCount = await Job.countDocuments({ recruiter: profile._id, isActive: true });
      if (activeCount >= platformSettings.maxActiveJobsPerRecruiter) {
        return res.status(400).json({
          detail: `Active job limit reached (${platformSettings.maxActiveJobsPerRecruiter}). Close an existing role to post a new one.`,
        });
      }
    }

    // Resolve skill IDs
    const skillIds = [];
    if (Array.isArray(skills)) {
      for (const skillName of skills.filter(Boolean)) {
        const skillDoc = await Skill.findOneAndUpdate(
          { name: skillName.trim() },
          { $setOnInsert: { name: skillName.trim(), category: 'General' } },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        skillIds.push(skillDoc._id);
      }
    }

    const job = await Job.create({
      recruiter: profile._id,
      title,
      companyName: company_name || profile.companyName,
      description,
      location,
      jobType: (job_type || 'Internship').replace('_', '-'),
      experienceLevel: (experience_level || 'Entry-level').replace('_', '-'),
      salaryRange: salary_range || '',
      applicationDeadline: application_deadline ? new Date(application_deadline) : null,
      externalUrl: external_url || '',
      isActive: is_active !== undefined ? is_active : true,
      requiredSkills: skillIds,
    });

    await job.populate('requiredSkills');
    await job.populate('recruiter');

    await notifyPublishedJob(job);
    notifyAdmins({
      type: 'admin_job_posted',
      title: 'New Job Posted',
      message: `A new job posting was created: "${job.title}".`,
      icon: 'briefcase',
      linkUrl: '/admin/dashboard',
      eventKey: `job_posted:${job._id.toString()}`,
    });

    return res.status(201).json(formatJob(job, 0));
  } catch (err) {
    next(err);
  }
};

// GET /api/jobs/:id
const getJob = async (req, res, next) => {
  try {
    const jobId = req.params.id;
    const job = await Job.findById(jobId)
      .populate('requiredSkills')
      .populate('recruiter');

    if (!job) {
      return res.status(404).json({ detail: 'Job not found.' });
    }

    const applicationsCount = await Application.countDocuments({
      job: job._id,
      status: { $ne: 'Withdrawn' },
    });
    const data = formatJob(job, applicationsCount);

    // If authenticated student, compute match analysis
    if (req.user && req.user.role === 'student') {
      const profile = await StudentProfile.findOne({ user: req.user._id });
      if (profile) {
        const studentSkills = await StudentSkill.find({ studentProfile: profile._id }).populate('skill');
        const studentSkillNames = studentSkills.map((ss) => ss.skill?.name).filter(Boolean);
        const reqSkills = data.required_skills;
        data.match_analysis = calculateMatch(studentSkillNames, reqSkills);

        const applied = await Application.findOne({ studentProfile: profile._id, job: job._id });
        data.has_applied = !!applied;
        data.application_status = applied ? applied.status?.replace('_', ' ') : null;
        data.application_note = applied?.statusNote || '';
      }
    }

    return res.status(200).json(data);
  } catch (err) {
    next(err);
  }
};

// GET /api/jobs/:id/pdf
const downloadJobPdf = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('requiredSkills')
      .populate('recruiter');

    if (!job) {
      return res.status(404).json({ detail: 'Job not found.' });
    }

    const pdf = createSimplePdf(job);
    const safeTitle = (job.title || 'job-profile')
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase();

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeTitle || 'job-profile'}.pdf"`);
    res.setHeader('Content-Length', pdf.length);
    return res.status(200).send(pdf);
  } catch (err) {
    next(err);
  }
};

// PUT /api/jobs/:id
const updateJob = async (req, res, next) => {
  try {
    const jobId = req.params.id;
    const profile = await RecruiterProfile.findOne({ user: req.user._id });
    if (!profile) return res.status(404).json({ detail: 'Recruiter profile not found.' });

    const job = await Job.findOne({ _id: jobId, recruiter: profile._id });
    if (!job) return res.status(404).json({ detail: 'Job not found or not owned by you.' });
    const wasActive = job.isActive;

    const {
      title, company_name, description, location, job_type,
      experience_level, salary_range, application_deadline,
      external_url, is_active, skills,
    } = req.body;

    if (title !== undefined) job.title = title;
    if (company_name !== undefined) job.companyName = company_name;
    if (description !== undefined) job.description = description;
    if (location !== undefined) job.location = location;
    if (job_type !== undefined) job.jobType = job_type.replace('_', '-');
    if (experience_level !== undefined) job.experienceLevel = experience_level.replace('_', '-');
    if (salary_range !== undefined) job.salaryRange = salary_range;
    if (application_deadline !== undefined) {
      job.applicationDeadline = application_deadline ? new Date(application_deadline) : null;
    }
    if (external_url !== undefined) job.externalUrl = external_url;
    if (is_active !== undefined) job.isActive = is_active;

    if (skills !== undefined) {
      const skillIds = [];
      for (const skillName of (skills || []).filter(Boolean)) {
        const skillDoc = await Skill.findOneAndUpdate(
          { name: skillName.trim() },
          { $setOnInsert: { name: skillName.trim(), category: 'General' } },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        skillIds.push(skillDoc._id);
      }
      job.requiredSkills = skillIds;
    }

    await job.save();
    await job.populate('requiredSkills');
    await job.populate('recruiter');

    if (!wasActive && job.isActive) {
      await notifyPublishedJob(job);
    }

    const appCount = await Application.countDocuments({
      job: job._id,
      status: { $ne: 'Withdrawn' },
    });
    return res.status(200).json(formatJob(job, appCount));
  } catch (err) {
    next(err);
  }
};

// DELETE /api/jobs/:id
const deleteJob = async (req, res, next) => {
  try {
    const jobId = req.params.id;
    const profile = await RecruiterProfile.findOne({ user: req.user._id });
    if (!profile) return res.status(404).json({ detail: 'Recruiter profile not found.' });

    const job = await Job.findOneAndDelete({ _id: jobId, recruiter: profile._id });
    if (!job) return res.status(404).json({ detail: 'Job not found or not owned by you.' });

    // Clean up applications & match results
    await Application.deleteMany({ job: jobId });
    await MatchResult.deleteMany({ job: jobId });

    return res.status(200).json({ message: 'Job posting deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

// GET /api/jobs/:id/applications (recruiter only)
const getJobApplicants = async (req, res, next) => {
  try {
    const jobId = req.params.id;
    const profile = await RecruiterProfile.findOne({ user: req.user._id });
    if (!profile) return res.status(404).json({ detail: 'Recruiter profile not found.' });

    const job = await Job.findOne({ _id: jobId, recruiter: profile._id })
      .populate('requiredSkills')
      .populate('recruiter');
    if (!job) return res.status(404).json({ detail: 'Job not found or not owned by you.' });

    const applications = await Application.find({ job: jobId })
      .populate({
        path: 'studentProfile',
        populate: { path: 'user' },
      })
      .sort({ appliedAt: -1 });

    const jobRequiredSkills = (job.requiredSkills || []).map((s) => s.name || s).filter(Boolean);

    const formatted = await Promise.all(
      applications.map(async (app) => {
        if (!app.studentProfile) return formatApplication(app);

        const [skills, latestResume, matchResult] = await Promise.all([
          StudentSkill.find({ studentProfile: app.studentProfile._id }).populate('skill'),
          Resume.findOne({ studentProfile: app.studentProfile._id }).sort({ uploadedAt: -1 }),
          MatchResult.findOne({ studentProfile: app.studentProfile._id, job: jobId }),
        ]);

        const studentSkillNames = skills.map((ss) => ss.skill?.name).filter(Boolean);
        const matchAnalysis =
          jobRequiredSkills.length > 0
            ? calculateMatch(studentSkillNames, jobRequiredSkills)
            : matchResult
              ? {
                match_score: matchResult.matchScore,
                matched_skills: matchResult.matchedSkills || [],
                missing_skills: matchResult.missingSkills || [],
                total_required: (matchResult.matchedSkills?.length || 0) + (matchResult.missingSkills?.length || 0),
              }
              : null;

        return formatApplication(app, skills, latestResume, matchAnalysis);
      })
    );

    const activeApplicantsCount = formatted.filter(
      (application) => application.status !== 'Withdrawn'
    ).length;

    return res.status(200).json({
      job: formatJob(job, activeApplicantsCount),
      applicants: formatted,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/jobs/:id/report
const reportJob = async (req, res, next) => {
  try {
    const reason = (req.body?.reason || '').trim();
    const details = (req.body?.details || '').trim();
    if (!reason) {
      return res.status(400).json({ detail: 'Please select a reason for reporting this listing.' });
    }

    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ detail: 'Job not found.' });
    }

    const alreadyReported = (job.reports || []).some(
      (r) => r.reporter && r.reporter.toString() === req.user._id.toString()
    );
    if (alreadyReported) {
      return res.status(400).json({ detail: 'You have already reported this job posting.' });
    }

    job.reports = [
      ...(job.reports || []),
      {
        reporter: req.user._id,
        reason: reason.slice(0, 120),
        details: details.slice(0, 500),
        createdAt: new Date(),
      },
    ];
    job.isFlagged = true;
    job.flagCount = job.reports.length;
    job.flaggedAt = job.flaggedAt || new Date();
    await job.save();

    notifyAdmins({
      type: 'admin_job_reported',
      title: 'Job Listing Flagged',
      message: `Job "${job.title}" (${job.companyName}) was reported: ${reason}.`,
      icon: 'alert',
      linkUrl: '/admin/jobs',
      eventKey: `job_reported:${job._id.toString()}:${job.flagCount}`,
    });

    return res.status(201).json({
      message: 'Thank you. This listing has been flagged for administrator review.',
      flag_count: job.flagCount,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listJobs,
  createJob,
  getJob,
  downloadJobPdf,
  updateJob,
  deleteJob,
  getJobApplicants,
  reportJob,
  formatJob,
  formatCompanyDetails,
};
