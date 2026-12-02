/**
 * Application Controller — submit, list own, update status (Mongoose version)
 */

const path = require('path');
const { Application, StudentProfile, RecruiterProfile, Job, StudentSkill, Resume, MatchResult } = require('../models');
const { createNotification, notifyAdmins } = require('./notificationController');

const VALID_STATUSES = ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Rejected', 'Selected'];
const WITHDRAWAL_ALLOWED_STATUSES = ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled'];
const WITHDRAWAL_REASONS = [
  'I received another job offer.',
  'I am no longer interested in this position.',
  'The job role does not match my career goals.',
  'I accepted an offer from another company.',
  'I am not available for the interview.',
  'I applied by mistake.',
  'Personal reasons.',
  'Other (please specify).',
];
const OTHER_WITHDRAWAL_REASON = 'Other (please specify).';
const STATUS_NOTIFICATION_MESSAGES = {
  Applied: ({ jobTitle, companyName }) =>
    `Your application for ${jobTitle} at ${companyName} is marked as Applied.`,
  Shortlisted: ({ jobTitle, companyName }) =>
    `Congratulations! You have been shortlisted for ${jobTitle} at ${companyName}.`,
  Rejected: ({ jobTitle, companyName }) =>
    `Your application for ${jobTitle} at ${companyName} was not selected.`,
  'Under Review': ({ jobTitle, companyName }) =>
    `Your application for ${jobTitle} at ${companyName} is currently under review.`,
  'Interview Scheduled': ({ jobTitle, companyName }) =>
    `An interview has been scheduled for ${jobTitle} at ${companyName}.`,
  Selected: ({ jobTitle, companyName }) =>
    `Congratulations! You have been selected for ${jobTitle} at ${companyName}.`,
};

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

function formatInterviewDetails(details) {
  if (!details) return null;
  const hasAny = details.scheduledAt || details.mode || details.meetingLink || details.location;
  if (!hasAny) return null;
  return {
    scheduled_at: details.scheduledAt || null,
    mode: details.mode || '',
    meeting_link: details.meetingLink || '',
    location: details.location || '',
  };
}

function formatApplication(app, jobAppCount = 0, matchScore = null, studentSkills = [], latestResume = null) {
  const student = app.studentProfile;
  return {
    id: app._id.toString(),
    job_id: app.job?._id ? app.job._id.toString() : app.job?.toString(),
    job_details: app.job && app.job.title ? formatJob(app.job, jobAppCount) : null,
    student_details: student
      ? {
        id: student._id.toString(),
        username: student.user?.username || null,
        full_name: student.fullName,
        email: student.user?.email,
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
    status: app.status,
    status_note: app.statusNote || '',
    status_updated_at: app.statusUpdatedAt || null,
    interview_details: formatInterviewDetails(app.interviewDetails),
    withdrawal_reason: app.withdrawalReason || null,
    withdrawal_details: app.withdrawalDetails || '',
    withdrawn_at: app.withdrawnAt || null,
    cover_letter: app.coverLetter,
    applied_at: app.appliedAt,
    updated_at: app.updatedAt,
    match_score: matchScore,
  };
}

// POST /api/applications — student submits application
const createApplication = async (req, res, next) => {
  try {
    let profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = await StudentProfile.create({
        user: req.user._id,
        fullName: req.user.username,
      });
    }

    const { job_id, cover_letter } = req.body;
    if (!job_id) {
      return res.status(400).json({ detail: 'job_id is required.' });
    }

    const job = await Job.findOne({ _id: job_id, isActive: true })
      .populate('requiredSkills')
      .populate('recruiter');

    if (!job) {
      return res.status(404).json({ detail: 'Active job not found.' });
    }
    if (job.applicationDeadline && new Date(job.applicationDeadline) <= new Date()) {
      return res.status(409).json({ detail: 'This job has expired and is no longer accepting applications.' });
    }

    // Prevent duplicate applications
    const existing = await Application.findOne({
      studentProfile: profile._id,
      job: job._id,
    });
    if (existing) {
      return res.status(400).json({ detail: 'You have already submitted an application for this job.' });
    }

    const app = await Application.create({
      studentProfile: profile._id,
      job: job._id,
      status: 'Applied',
      coverLetter: cover_letter || '',
    });

    const [skills, latestResume, matchResult, jobAppCount] = await Promise.all([
      StudentSkill.find({ studentProfile: profile._id }).populate('skill'),
      Resume.findOne({ studentProfile: profile._id }).sort({ uploadedAt: -1 }),
      MatchResult.findOne({ studentProfile: profile._id, job: job._id }),
      Application.countDocuments({ job: job._id, status: { $ne: 'Withdrawn' } }),
    ]);

    app.job = job;
    app.studentProfile = profile;

    // ── Generate notification for successful application submission ──
    // Fire-and-forget: do not await — notification failure must never block the response
    createNotification({
      userId: req.user._id,
      type: 'application_submitted',
      title: 'Application Submitted',
      message: `Your application for "${job.title}" at ${job.companyName} has been submitted successfully.`,
      icon: 'send',
      linkUrl: '/student/applications',
      eventKey: `application_submitted:${app._id.toString()}`,
    }).catch((err) => {
      console.error('[Application] Failed to create submission notification:', err.message);
    });

    // Notify recruiter when a candidate applies
    if (job.recruiter?.user) {
      const candidateName = profile.fullName || req.user.username;
      createNotification({
        userId: job.recruiter.user,
        type: 'application_submitted',
        title: 'New Application Received!',
        message: `${candidateName} has applied for ${job.title}.`,
        icon: 'briefcase',
        linkUrl: `/recruiter/jobs/${job._id.toString()}/applicants`,
        eventKey: `recruiter_new_applicant:${app._id.toString()}`,
      }).catch((err) => {
        console.error('[Application] Failed to create recruiter notification:', err.message);
      });
    }

    notifyAdmins({
      type: 'admin_application_activity',
      title: 'New Application Activity',
      message: `A student submitted an application for "${job.title}".`,
      icon: 'filetext',
      linkUrl: '/admin/dashboard',
      eventKey: `application_submitted:${app._id.toString()}`,
    });

    return res.status(201).json(
      formatApplication(app, jobAppCount, matchResult?.matchScore ?? null, skills, latestResume)
    );
  } catch (err) {
    next(err);
  }
};

// GET /api/applications/my — student views own applications
const getMyApplications = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(200).json([]);
    }

    const apps = await Application.find({ studentProfile: profile._id })
      .populate({
        path: 'job',
        populate: ['requiredSkills', 'recruiter'],
      })
      .sort({ appliedAt: -1 });

    const jobIds = apps.map((a) => a.job?._id).filter(Boolean);
    const [counts, studentSkills, latestResume, matchResults] = await Promise.all([
      Application.aggregate([
        { $match: { job: { $in: jobIds }, status: { $ne: 'Withdrawn' } } },
        { $group: { _id: '$job', count: { $sum: 1 } } },
      ]),
      StudentSkill.find({ studentProfile: profile._id }).populate('skill'),
      Resume.findOne({ studentProfile: profile._id }).sort({ uploadedAt: -1 }),
      MatchResult.find({ studentProfile: profile._id }),
    ]);

    const countsMap = {};
    for (const c of counts) countsMap[c._id.toString()] = c.count;

    const matchesMap = {};
    for (const m of matchResults) matchesMap[m.job.toString()] = m.matchScore;

    const formatted = apps.map((app) => {
      const jobIdStr = app.job?._id ? app.job._id.toString() : '';
      return formatApplication(
        app,
        countsMap[jobIdStr] || 0,
        matchesMap[jobIdStr] ?? null,
        studentSkills,
        latestResume
      );
    });

    return res.status(200).json(formatted);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/applications/:id/withdraw — student withdraws their own active application
const withdrawApplication = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ detail: 'Application not found.' });
    }

    const application = await Application.findOne({
      _id: req.params.id,
      studentProfile: profile._id,
    })
      .populate({
        path: 'job',
        populate: ['requiredSkills', 'recruiter'],
      })
      .populate({
        path: 'studentProfile',
        populate: { path: 'user' },
      });

    if (!application) {
      return res.status(404).json({ detail: 'Application not found.' });
    }

    if (!WITHDRAWAL_ALLOWED_STATUSES.includes(application.status)) {
      return res.status(409).json({
        detail: application.status === 'Withdrawn'
          ? 'This application has already been withdrawn.'
          : 'This application can no longer be withdrawn.',
      });
    }

    const { withdrawal_reason: reason, withdrawal_details: rawDetails } = req.body;
    const details = typeof rawDetails === 'string' ? rawDetails.trim() : '';
    if (!WITHDRAWAL_REASONS.includes(reason)) {
      return res.status(400).json({ detail: 'Select a valid reason for withdrawal.' });
    }
    if (reason === OTHER_WITHDRAWAL_REASON && !details) {
      return res.status(400).json({ detail: 'Please enter your reason for withdrawal.' });
    }

    const now = new Date();
    const updatedApplication = await Application.findOneAndUpdate(
      {
        _id: application._id,
        studentProfile: profile._id,
        status: { $in: WITHDRAWAL_ALLOWED_STATUSES },
      },
      {
        $set: {
          status: 'Withdrawn',
          withdrawalReason: reason,
          withdrawalDetails: reason === OTHER_WITHDRAWAL_REASON ? details : '',
          withdrawnAt: now,
          statusUpdatedAt: now,
        },
      },
      { new: true, runValidators: true }
    );

    if (!updatedApplication) {
      return res.status(409).json({ detail: 'This application can no longer be withdrawn.' });
    }

    application.status = updatedApplication.status;
    application.withdrawalReason = updatedApplication.withdrawalReason;
    application.withdrawalDetails = updatedApplication.withdrawalDetails;
    application.withdrawnAt = updatedApplication.withdrawnAt;
    application.statusUpdatedAt = updatedApplication.statusUpdatedAt;
    application.updatedAt = updatedApplication.updatedAt;

    const reasonText = reason === OTHER_WITHDRAWAL_REASON ? details : reason;
    const studentName = application.studentProfile.fullName || application.studentProfile.user?.username || 'A student';
    const recruiterUserId = application.job?.recruiter?.user;
    if (recruiterUserId) {
      try {
        await createNotification({
          userId: recruiterUserId,
          type: 'application_withdrawn',
          title: 'Application Withdrawn',
          message: `${studentName} has withdrawn their application for ${application.job.title}. Reason: ${reasonText}`,
          icon: 'briefcase',
          linkUrl: `/recruiter/jobs/${application.job._id.toString()}/applicants`,
          eventKey: `application_withdrawn:${application._id.toString()}`,
        });
      } catch (err) {
        console.error('[Application] Failed to create withdrawal notification:', err.message);
      }
    } else {
      console.error(`[Application] Cannot notify recruiter: application ${application._id} has no recruiter user.`);
    }

    const [skills, latestResume, matchResult, jobAppCount] = await Promise.all([
      StudentSkill.find({ studentProfile: profile._id }).populate('skill'),
      Resume.findOne({ studentProfile: profile._id }).sort({ uploadedAt: -1 }),
      MatchResult.findOne({ studentProfile: profile._id, job: application.job._id }),
      Application.countDocuments({ job: application.job._id, status: { $ne: 'Withdrawn' } }),
    ]);

    return res.status(200).json(
      formatApplication(application, jobAppCount, matchResult?.matchScore ?? null, skills, latestResume)
    );
  } catch (err) {
    next(err);
  }
};

// PATCH /api/applications/:id/status — recruiter updates applicant status
const updateStatus = async (req, res, next) => {
  try {
    const appId = req.params.id;
    const profile = await RecruiterProfile.findOne({ user: req.user._id });
    if (!profile) return res.status(404).json({ detail: 'Recruiter profile not found.' });

    let application = await Application.findById(appId)
      .populate('job')
      .populate({
        path: 'studentProfile',
        populate: { path: 'user' },
      });

    if (!application || !application.job || application.job.recruiter.toString() !== profile._id.toString()) {
      return res.status(404).json({ detail: 'Application not found or not associated with your jobs.' });
    }
    if (application.status === 'Withdrawn') {
      return res.status(409).json({ detail: 'Withdrawn applications cannot be changed.' });
    }

    const normalizedStatus = (req.body.status || '').replace('_', ' ');
    if (!VALID_STATUSES.includes(normalizedStatus)) {
      return res.status(400).json({
        detail: `Invalid status '${req.body.status}'. Allowed: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const rawNote = req.body.status_note ?? req.body.note;
    const hasNoteInBody = typeof rawNote === 'string';
    const trimmedNote = hasNoteInBody ? rawNote.trim() : application.statusNote || '';

    const rawInterview = req.body.interview_details;
    const hasInterviewInBody = rawInterview && typeof rawInterview === 'object';
    let parsedInterview = null;
    if (hasInterviewInBody) {
      const validModes = new Set(['', 'Online', 'In-person', 'Phone']);
      const mode = typeof rawInterview.mode === 'string' ? rawInterview.mode.trim() : '';
      if (!validModes.has(mode)) {
        return res.status(400).json({ detail: 'Invalid interview mode. Allowed: Online, In-person, Phone.' });
      }
      let scheduledAt = null;
      if (rawInterview.scheduled_at) {
        const d = new Date(rawInterview.scheduled_at);
        if (Number.isNaN(d.getTime())) {
          return res.status(400).json({ detail: 'Invalid interview date/time.' });
        }
        scheduledAt = d;
      }
      parsedInterview = {
        scheduledAt,
        mode,
        meetingLink: typeof rawInterview.meeting_link === 'string' ? rawInterview.meeting_link.trim() : '',
        location: typeof rawInterview.location === 'string' ? rawInterview.location.trim() : '',
      };
    }

    const previousStatus = application.status;
    const previousNote = application.statusNote || '';
    const statusChanged = previousStatus !== normalizedStatus;
    const noteChanged = hasNoteInBody && trimmedNote !== previousNote;
    const prevInterview = formatInterviewDetails(application.interviewDetails);
    const nextInterview = hasInterviewInBody ? formatInterviewDetails(parsedInterview) : prevInterview;
    const interviewChanged =
      hasInterviewInBody && JSON.stringify(prevInterview) !== JSON.stringify(nextInterview);

    if (statusChanged || noteChanged || interviewChanged) {
      const now = new Date();
      const updatePayload = {
        status: normalizedStatus,
        statusUpdatedAt: now,
      };
      if (hasNoteInBody) {
        updatePayload.statusNote = trimmedNote;
      }
      if (hasInterviewInBody) {
        updatePayload.interviewDetails = parsedInterview;
      }

      const updatedApplication = await Application.findOneAndUpdate(
        { _id: application._id, status: previousStatus },
        { $set: updatePayload },
        { new: true, runValidators: true }
      );

      if (!updatedApplication) {
        const latestApplication = await Application.findById(application._id)
          .populate('job')
          .populate({
            path: 'studentProfile',
            populate: { path: 'user' },
          });

        if (!latestApplication || latestApplication.status !== normalizedStatus) {
          return res.status(409).json({ detail: 'Application status changed concurrently. Refresh and try again.' });
        }

        application = latestApplication;
      } else {
        application.status = updatedApplication.status;
        application.statusNote = updatedApplication.statusNote;
        application.statusUpdatedAt = updatedApplication.statusUpdatedAt;
        if (hasInterviewInBody) {
          application.interviewDetails = updatedApplication.interviewDetails;
        }
        application.updatedAt = updatedApplication.updatedAt;

        const messageBuilder = STATUS_NOTIFICATION_MESSAGES[normalizedStatus];
        const baseMessage = messageBuilder
          ? messageBuilder({
            jobTitle: application.job.title,
            companyName: application.job.companyName,
          })
          : `Your application status for ${application.job.title} at ${application.job.companyName} is now ${normalizedStatus}.`;

        const interviewParts = [];
        if (normalizedStatus === 'Interview Scheduled' && nextInterview) {
          if (nextInterview.scheduled_at) {
            interviewParts.push(`When: ${new Date(nextInterview.scheduled_at).toLocaleString()}`);
          }
          if (nextInterview.mode) interviewParts.push(`Mode: ${nextInterview.mode}`);
          if (nextInterview.location) interviewParts.push(`Location: ${nextInterview.location}`);
          if (nextInterview.meeting_link) interviewParts.push(`Link: ${nextInterview.meeting_link}`);
        }
        const interviewSummary = interviewParts.length ? ` (${interviewParts.join(' | ')})` : '';

        const finalMessage = trimmedNote
          ? `${baseMessage}${interviewSummary} Message from recruiter: "${trimmedNote}"`
          : `${baseMessage}${interviewSummary}`;

        const studentUserId = application.studentProfile.user?._id;
        if (!studentUserId) {
          throw new Error('Cannot notify student: application has no associated user.');
        }

        await createNotification({
          userId: studentUserId,
          type: 'application_status',
          title:
            normalizedStatus === 'Rejected'
              ? 'Application Update — Not Selected'
              : `Application Status: ${normalizedStatus}`,
          message: finalMessage,
          icon: 'briefcase',
          linkUrl: `/jobs/${application.job._id.toString()}`,
          eventKey: `application_status:${application._id}:${previousStatus}:${normalizedStatus}:${updatedApplication.updatedAt.getTime()}`,
        });

        notifyAdmins({
          type: 'admin_application_activity',
          title: 'Application Status Updated',
          message: `An application for "${application.job.title}" changed to ${normalizedStatus}.`,
          icon: 'filetext',
          linkUrl: '/admin/dashboard',
          eventKey: `application_status:${application._id}:${previousStatus}:${normalizedStatus}:${updatedApplication.updatedAt.getTime()}`,
        });
      }
    }

    const [skills, latestResume, matchResult, jobAppCount] = await Promise.all([
      StudentSkill.find({ studentProfile: application.studentProfile._id }).populate('skill'),
      Resume.findOne({ studentProfile: application.studentProfile._id }).sort({ uploadedAt: -1 }),
      MatchResult.findOne({ studentProfile: application.studentProfile._id, job: application.job._id }),
      Application.countDocuments({ job: application.job._id, status: { $ne: 'Withdrawn' } }),
    ]);

    return res.status(200).json(
      formatApplication(application, jobAppCount, matchResult?.matchScore ?? null, skills, latestResume)
    );
  } catch (err) {
    next(err);
  }
};

module.exports = { createApplication, getMyApplications, withdrawApplication, updateStatus };
