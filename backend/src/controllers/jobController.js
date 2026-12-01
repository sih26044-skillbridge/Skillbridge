/**
 * Job Controller — list, create, detail, update, delete, applicant list (Mongoose version)
 */

const path = require('path');
const { Job, RecruiterProfile, StudentProfile, StudentSkill, Skill, Application, MatchResult, Resume } = require('../models');
const { calculateMatch } = require('../services/matcher');
const { createNotification } = require('./notificationController');

/** Format Job for API responses */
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

/** Format Application for recruiter applicant view */
function formatApplication(app, studentSkills = [], latestResume = null, matchAnalysis = null) {
  const student = app.studentProfile;
  return {
    id: app._id.toString(),
    status: app.status?.replace('_', ' ') || app.status,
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
      { $match: { job: { $in: jobIds } } },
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

    const applicationsCount = await Application.countDocuments({ job: job._id });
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
      }
    }

    return res.status(200).json(data);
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

    const appCount = await Application.countDocuments({ job: job._id });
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

    return res.status(200).json({
      job: formatJob(job, formatted.length),
      applicants: formatted,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listJobs,
  createJob,
  getJob,
  updateJob,
  deleteJob,
  getJobApplicants,
  formatJob,
};
