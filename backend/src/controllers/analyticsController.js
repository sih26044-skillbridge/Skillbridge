const {
  Application,
  Job,
  MatchResult,
  StudentProfile,
  StudentSkill,
} = require('../models');
const { createTextPdf, wrapPdfText } = require('../utils/pdf');

const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Withdrawn',
];
const ACTIVE_STATUSES = ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled'];
const STATUS_TREND_STATUSES = ['Shortlisted', 'Interview Scheduled', 'Selected'];
const VALID_RANGES = new Set(['7d', '30d', '3m', '6m', 'all']);
const EMPTY_STATUS_COUNTS = Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, 0]));

function subtractUtcMonths(date, months) {
  const day = date.getUTCDate();
  const result = new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth() - months,
    1,
    date.getUTCHours(),
    date.getUTCMinutes(),
    date.getUTCSeconds(),
    date.getUTCMilliseconds()
  ));
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

function getRangeStart(range, now = new Date()) {
  if (range === '7d' || range === '30d') {
    const start = startOfUtcDay(now);
    start.setUTCDate(start.getUTCDate() - (range === '7d' ? 6 : 29));
    return start;
  }
  if (range === '3m') return subtractUtcMonths(now, 3);
  if (range === '6m') return subtractUtcMonths(now, 6);
  return null;
}

function getOverviewPipeline(studentProfileId, range, now) {
  const start = getRangeStart(range, now);
  const dateFormat = range === 'all' ? '%Y-%m' : '%Y-%m-%d';
  const appliedAtFilter = { $type: 'date' };
  const statusUpdatedAtFilter = { $type: 'date' };
  if (start) {
    appliedAtFilter.$gte = start;
    statusUpdatedAtFilter.$gte = start;
  }

  return [
    { $match: { studentProfile: studentProfileId } },
    {
      $facet: {
        statusCounts: [
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ],
        jobRoles: [
          {
            $lookup: {
              from: Job.collection.name,
              localField: 'job',
              foreignField: '_id',
              as: 'job',
            },
          },
          { $unwind: '$job' },
          {
            $group: {
              _id: { $ifNull: ['$job.title', 'Untitled role'] },
              totalApplications: { $sum: 1 },
              shortlistedApplications: {
                $sum: { $cond: [{ $eq: ['$status', 'Shortlisted'] }, 1, 0] },
              },
              selectedApplications: {
                $sum: { $cond: [{ $eq: ['$status', 'Selected'] }, 1, 0] },
              },
            },
          },
          { $sort: { totalApplications: -1, _id: 1 } },
          { $limit: 20 },
        ],
        applicationActivity: [
          { $match: { appliedAt: appliedAtFilter } },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: dateFormat,
                  date: '$appliedAt',
                  timezone: 'UTC',
                },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ],
        statusActivity: [
          {
            $match: {
              status: { $in: STATUS_TREND_STATUSES },
              statusUpdatedAt: statusUpdatedAtFilter,
            },
          },
          {
            $group: {
              _id: {
                date: {
                  $dateToString: {
                    format: dateFormat,
                    date: '$statusUpdatedAt',
                    timezone: 'UTC',
                  },
                },
                status: '$status',
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { '_id.date': 1 } },
        ],
      },
    },
  ];
}

function startOfUtcDay(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function startOfUtcWeek(date) {
  const result = startOfUtcDay(date);
  const daysSinceMonday = (result.getUTCDay() + 6) % 7;
  result.setUTCDate(result.getUTCDate() - daysSinceMonday);
  return result;
}

function dayKey(date) {
  return date.toISOString().slice(0, 10);
}

function monthKey(date) {
  return date.toISOString().slice(0, 7);
}

function trendBucketKey(dateKey, granularity) {
  if (granularity === 'month') return dateKey;
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  return granularity === 'week' ? dayKey(startOfUtcWeek(date)) : dateKey;
}

function trendLabel(key, granularity) {
  const date = new Date(`${key}${granularity === 'month' ? '-01' : ''}T00:00:00.000Z`);
  if (granularity === 'month') {
    return new Intl.DateTimeFormat('en', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  }
  const label = new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
  return granularity === 'week' ? `Week of ${label}` : label;
}

function createTrendSeries(range, now, applicationActivity, statusActivity) {
  const granularity = range === 'all'
    ? 'month'
    : ['3m', '6m'].includes(range)
      ? 'week'
      : 'day';
  let keys = [];

  if (granularity === 'month') {
    const firstMonth = applicationActivity
      .map((row) => row._id)
      .sort()[0];
    if (firstMonth) {
      const start = new Date(`${firstMonth}-01T00:00:00.000Z`);
      const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      for (let cursor = start; cursor <= end; cursor = new Date(Date.UTC(
        cursor.getUTCFullYear(),
        cursor.getUTCMonth() + 1,
        1
      ))) {
        keys.push(monthKey(cursor));
      }
    }
  } else {
    const start = getRangeStart(range, now);
    let cursor = granularity === 'week' ? startOfUtcWeek(start) : startOfUtcDay(start);
    const end = granularity === 'week' ? startOfUtcWeek(now) : startOfUtcDay(now);
    while (cursor <= end) {
      keys.push(dayKey(cursor));
      cursor = new Date(cursor.getTime() + (granularity === 'week' ? 7 : 1) * 24 * 60 * 60 * 1000);
    }
  }

  const rows = new Map(keys.map((key) => [
    key,
    {
      date: key,
      label: trendLabel(key, granularity),
      applications: 0,
      shortlisted: 0,
      interviews: 0,
      selected: 0,
    },
  ]));

  for (const activity of applicationActivity) {
    const key = trendBucketKey(activity._id, granularity);
    const row = rows.get(key);
    if (row) row.applications += activity.count;
  }

  const statusKeys = {
    Shortlisted: 'shortlisted',
    'Interview Scheduled': 'interviews',
    Selected: 'selected',
  };
  for (const activity of statusActivity) {
    const key = trendBucketKey(activity._id.date, granularity);
    const row = rows.get(key);
    const property = statusKeys[activity._id.status];
    if (row && property) row[property] += activity.count;
  }

  return {
    granularity,
    points: [...rows.values()],
  };
}

function getSkillGaps(skillRows, matchResults) {
  const availableByName = new Map();
  for (const row of skillRows) {
    const name = row.skill?.name?.trim();
    if (name && !availableByName.has(name.toLowerCase())) {
      availableByName.set(name.toLowerCase(), name);
    }
  }

  const gaps = new Map();
  const matchedJobIds = new Set();
  for (const matchResult of matchResults) {
    const job = matchResult.job;
    if (!job) continue;

    const jobId = String(job._id);
    matchedJobIds.add(jobId);
    const missingForJob = new Map();
    for (const name of matchResult.missingSkills || []) {
      if (typeof name === 'string' && name.trim()) {
        missingForJob.set(name.trim().toLowerCase(), name.trim());
      }
    }
    for (const requiredSkill of job.requiredSkills || []) {
      const name = requiredSkill?.name?.trim();
      if (name && !availableByName.has(name.toLowerCase())) {
        missingForJob.set(name.toLowerCase(), name);
      }
    }

    for (const [normalizedName, name] of missingForJob) {
      if (availableByName.has(normalizedName)) continue;
      const current = gaps.get(normalizedName) || {
        name,
        jobIds: new Set(),
        matchScoreTotal: 0,
        matchScoreCount: 0,
      };
      if (!current.jobIds.has(jobId)) {
        current.jobIds.add(jobId);
        if (Number.isFinite(matchResult.matchScore)) {
          current.matchScoreTotal += matchResult.matchScore;
          current.matchScoreCount += 1;
        }
      }
      gaps.set(normalizedName, current);
    }
  }

  const missingSkills = [...gaps.values()]
    .map((gap) => ({
      name: gap.name,
      jobs_requiring: gap.jobIds.size,
      average_match_score: gap.matchScoreCount
        ? Math.round((gap.matchScoreTotal / gap.matchScoreCount) * 10) / 10
        : null,
    }))
    .sort((a, b) =>
      b.jobs_requiring - a.jobs_requiring ||
      (b.average_match_score || 0) - (a.average_match_score || 0) ||
      a.name.localeCompare(b.name)
    )
    .slice(0, 5);

  return {
    available: [...availableByName.values()].sort((a, b) => a.localeCompare(b)),
    missing: missingSkills,
    matched_jobs_count: matchedJobIds.size,
  };
}

function roundPercentage(value, total) {
  return total ? Math.round((value / total) * 1000) / 10 : 0;
}

function createCareerSuggestions(statistics, jobRoles, skills) {
  const suggestions = [];
  const successfulCurrentStatuses =
    statistics.shortlisted_applications +
    statistics.interview_scheduled_applications +
    statistics.selected_applications;

  if (statistics.total_applications >= 5 && successfulCurrentStatuses === 0) {
    suggestions.push({
      title: 'Review your application materials',
      description: `You have submitted ${statistics.total_applications} applications, and none are currently shortlisted, scheduled for interview, or selected. Compare your resume with each job description and highlight the required skills you already have.`,
      action_label: 'Improve Resume',
      action_url: '/student/resume-upload',
    });
  }

  const strongestRole = jobRoles.find(
    (role) => role.shortlisted_applications > 0 || role.selected_applications > 0
  );
  if (strongestRole) {
    suggestions.push({
      title: 'Build on a promising role match',
      description: `Your current application statuses include ${strongestRole.shortlisted_applications} shortlist(s) and ${strongestRole.selected_applications} selection(s) for ${strongestRole.role}. Explore similar opportunities that fit this role.`,
      action_label: 'Explore Recommended Jobs',
      action_url: '/student/recommendations',
    });
  }

  const topGap = skills.missing[0];
  if (topGap) {
    suggestions.push({
      title: 'Strengthen an in-demand skill',
      description: `${topGap.name} is missing from your profile and is required by ${topGap.jobs_requiring} matched active job(s). Add it to your learning plan if it aligns with your goals.`,
      action_label: 'View Learning Roadmap',
      action_url: '/student/roadmap',
    });
  }

  if (
    statistics.total_applications >= 5 &&
    statistics.interview_scheduled_applications === 0 &&
    statistics.selected_applications === 0
  ) {
    suggestions.push({
      title: 'Prepare for interview opportunities',
      description: `None of your ${statistics.total_applications} applications is currently marked Interview Scheduled. Practice role-specific technical and HR questions while you continue applying.`,
      action_label: 'Explore Recommended Jobs',
      action_url: '/student/recommendations',
    });
  }

  return suggestions;
}

function buildEmptyOverview(user, range, now = new Date()) {
  const statistics = {
    total_applications: 0,
    active_applications: 0,
    shortlisted_applications: 0,
    interview_scheduled_applications: 0,
    selected_applications: 0,
    rejected_applications: 0,
    withdrawn_applications: 0,
  };
  return {
    student_name: user?.username || 'Student',
    range,
    generated_at: now.toISOString(),
    statistics,
    distribution: APPLICATION_STATUSES.map((status) => ({
      status,
      count: 0,
      percentage: 0,
    })),
    success_rates: {
      shortlisting_rate: 0,
      interview_rate: 0,
      selection_rate: 0,
    },
    trends: createTrendSeries(range, now, [], []),
    job_roles: [],
    skills: { available: [], missing: [], matched_jobs_count: 0 },
    career_suggestions: [],
    status_history_note:
      'Status trends use the latest recorded status update only; earlier status changes are not stored by the current application model.',
  };
}

async function buildStudentOverview(user, range, now = new Date()) {
  const profile = await StudentProfile.findOne({ user: user._id }).select('_id fullName').lean();
  if (!profile) return buildEmptyOverview(user, range, now);

  const [aggregationResult, skillRows, matchResults] = await Promise.all([
    Application.aggregate(getOverviewPipeline(profile._id, range, now)),
    StudentSkill.find({ studentProfile: profile._id })
      .populate({ path: 'skill', select: 'name' })
      .lean(),
    MatchResult.find({ studentProfile: profile._id })
      .populate({
        path: 'job',
        match: { isActive: true },
        select: 'requiredSkills isActive',
        populate: { path: 'requiredSkills', select: 'name' },
      })
      .lean(),
  ]);

  const aggregate = aggregationResult[0] || {};
  const countsByStatus = { ...EMPTY_STATUS_COUNTS };
  for (const row of aggregate.statusCounts || []) {
    if (Object.prototype.hasOwnProperty.call(countsByStatus, row._id)) {
      countsByStatus[row._id] = row.count;
    }
  }

  const totalApplications = (aggregate.statusCounts || []).reduce((total, row) => total + row.count, 0);
  const statistics = {
    total_applications: totalApplications,
    active_applications: ACTIVE_STATUSES.reduce((total, status) => total + countsByStatus[status], 0),
    shortlisted_applications: countsByStatus.Shortlisted,
    interview_scheduled_applications: countsByStatus['Interview Scheduled'],
    selected_applications: countsByStatus.Selected,
    rejected_applications: countsByStatus.Rejected,
    withdrawn_applications: countsByStatus.Withdrawn,
  };
  const distribution = APPLICATION_STATUSES.map((status) => ({
    status,
    count: countsByStatus[status],
    percentage: roundPercentage(countsByStatus[status], totalApplications),
  }));
  const jobRoles = (aggregate.jobRoles || []).map((role) => ({
    role: role._id,
    total_applications: role.totalApplications,
    shortlisted_applications: role.shortlistedApplications,
    selected_applications: role.selectedApplications,
  }));
  const skills = getSkillGaps(skillRows, matchResults);

  return {
    student_name: profile.fullName || user.username || 'Student',
    range,
    generated_at: now.toISOString(),
    statistics,
    distribution,
    success_rates: {
      shortlisting_rate: roundPercentage(statistics.shortlisted_applications, totalApplications),
      interview_rate: roundPercentage(statistics.interview_scheduled_applications, totalApplications),
      selection_rate: roundPercentage(statistics.selected_applications, totalApplications),
    },
    trends: createTrendSeries(
      range,
      now,
      aggregate.applicationActivity || [],
      aggregate.statusActivity || []
    ),
    job_roles: jobRoles,
    skills,
    career_suggestions: createCareerSuggestions(statistics, jobRoles, skills),
    status_history_note:
      'Applications are grouped by appliedAt. Status trends use the latest recorded statusUpdatedAt and current status only; earlier status changes are not stored by the current application model.',
  };
}

function validateRange(value) {
  const range = value || '30d';
  return VALID_RANGES.has(range) ? range : null;
}

const getStudentOverview = async (req, res, next) => {
  try {
    if (Object.keys(req.query).some((key) => key !== 'range')) {
      return res.status(400).json({ detail: 'Unsupported analytics query parameter.' });
    }
    const range = validateRange(req.query.range);
    if (!range) {
      return res.status(400).json({ detail: 'range must be one of 7d, 30d, 3m, 6m, or all.' });
    }

    const overview = await buildStudentOverview(req.user, range);
    return res.status(200).json(overview);
  } catch (err) {
    next(err);
  }
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseIntegerQuery(value, fallback, min, max, label) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return { error: `${label} must be an integer between ${min} and ${max}.` };
  }
  const number = Number(value);
  if (number < min || number > max) {
    return { error: `${label} must be an integer between ${min} and ${max}.` };
  }
  return number;
}

const getStudentApplicationHistory = async (req, res, next) => {
  try {
    const allowedKeys = new Set(['page', 'limit', 'search', 'status', 'sort']);
    if (Object.keys(req.query).some((key) => !allowedKeys.has(key))) {
      return res.status(400).json({ detail: 'Unsupported application history query parameter.' });
    }

    const page = parseIntegerQuery(req.query.page, 1, 1, 100000, 'page');
    const limit = parseIntegerQuery(req.query.limit, 10, 1, 50, 'limit');
    if (typeof page === 'object') return res.status(400).json({ detail: page.error });
    if (typeof limit === 'object') return res.status(400).json({ detail: limit.error });

    if (req.query.search !== undefined && typeof req.query.search !== 'string') {
      return res.status(400).json({ detail: 'search must be a string.' });
    }
    const search = req.query.search?.trim() || '';
    if (search.length > 120) {
      return res.status(400).json({ detail: 'search must be 120 characters or fewer.' });
    }
    const status = req.query.status || 'All';
    if (status !== 'All' && !APPLICATION_STATUSES.includes(status)) {
      return res.status(400).json({ detail: 'status is not a supported application status.' });
    }
    const sort = req.query.sort || 'desc';
    if (!['asc', 'desc'].includes(sort)) {
      return res.status(400).json({ detail: 'sort must be asc or desc.' });
    }

    const profile = await StudentProfile.findOne({ user: req.user._id }).select('_id').lean();
    if (!profile) {
      return res.status(200).json({
        applications: [],
        pagination: { page, limit, total: 0, total_pages: 0 },
      });
    }

    const applicationMatch = { studentProfile: profile._id };
    if (status !== 'All') applicationMatch.status = status;
    const searchMatch = search
      ? {
          $match: {
            $or: [
              { 'job.title': new RegExp(escapeRegex(search), 'i') },
              { 'job.companyName': new RegExp(escapeRegex(search), 'i') },
            ],
          },
        }
      : null;
    const pipeline = [
      { $match: applicationMatch },
      {
        $lookup: {
          from: Job.collection.name,
          localField: 'job',
          foreignField: '_id',
          as: 'job',
        },
      },
      { $unwind: '$job' },
      ...(searchMatch ? [searchMatch] : []),
      { $sort: { appliedAt: sort === 'asc' ? 1 : -1, _id: sort === 'asc' ? 1 : -1 } },
      {
        $facet: {
          metadata: [{ $count: 'total' }],
          applications: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
              $project: {
                _id: 1,
                status: 1,
                appliedAt: 1,
                statusUpdatedAt: 1,
                job_id: '$job._id',
                job_title: '$job.title',
                company_name: '$job.companyName',
              },
            },
          ],
        },
      },
    ];

    const [result = { metadata: [], applications: [] }] = await Application.aggregate(pipeline);
    const applications = result.applications || [];
    const jobIds = applications.map((application) => application.job_id);
    const matchResults = jobIds.length
      ? await MatchResult.find({ studentProfile: profile._id, job: { $in: jobIds } })
          .select('job matchScore')
          .lean()
      : [];
    const scoresByJob = new Map(
      matchResults.map((matchResult) => [String(matchResult.job), matchResult.matchScore])
    );
    const total = result.metadata?.[0]?.total || 0;

    return res.status(200).json({
      applications: applications.map((application) => ({
        id: String(application._id),
        job_id: String(application.job_id),
        job_title: application.job_title,
        company_name: application.company_name,
        application_date: application.appliedAt,
        status: application.status,
        last_status_update: application.statusUpdatedAt || null,
        match_percentage: scoresByJob.get(String(application.job_id)) ?? null,
      })),
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

function addPdfSection(lines, title, values) {
  lines.push({ text: '' }, { text: title.toUpperCase(), size: 13 });
  for (const value of values) {
    for (const text of wrapPdfText(value, 88)) {
      lines.push({ text, size: 10 });
    }
  }
}

function createCareerReport(overview) {
  const lines = [
    { text: 'SkillBridge Career Insights Report', size: 20 },
    { text: `Student: ${overview.student_name}`, size: 12 },
    { text: `Generated: ${new Date(overview.generated_at).toLocaleString('en-US', { timeZone: 'UTC' })} UTC`, size: 10 },
  ];
  const stats = overview.statistics;
  addPdfSection(lines, 'Application Statistics', [
    `Total Applications Submitted: ${stats.total_applications}`,
    `Active Applications: ${stats.active_applications}`,
    `Shortlisted Applications: ${stats.shortlisted_applications}`,
    `Interview Scheduled: ${stats.interview_scheduled_applications}`,
    `Selected Applications: ${stats.selected_applications}`,
    `Rejected Applications: ${stats.rejected_applications}`,
    `Withdrawn Applications: ${stats.withdrawn_applications}`,
  ]);
  addPdfSection(lines, 'Application Success Rates', [
    `Shortlisting Rate: ${overview.success_rates.shortlisting_rate}%`,
    `Interview Rate: ${overview.success_rates.interview_rate}%`,
    `Selection Rate: ${overview.success_rates.selection_rate}%`,
  ]);
  addPdfSection(
    lines,
    'Job Role Analysis',
    overview.job_roles.length
      ? overview.job_roles.map((role) =>
          `${role.role}: ${role.total_applications} application(s), ${role.shortlisted_applications} shortlisted, ${role.selected_applications} selected`
        )
      : ['No application history is available yet.']
  );
  addPdfSection(
    lines,
    'Skills and Skill Gaps',
    [
      `Skills in profile: ${overview.skills.available.join(', ') || 'None listed'}`,
      ...(overview.skills.missing.length
        ? overview.skills.missing.map((skill) =>
            `${skill.name}: missing; required by ${skill.jobs_requiring} matched active job(s)`
          )
        : ['No missing skills were identified from available job matches.']),
    ]
  );
  addPdfSection(
    lines,
    'Personalized Career Suggestions',
    overview.career_suggestions.length
      ? overview.career_suggestions.map((suggestion) => `${suggestion.title}: ${suggestion.description}`)
      : ['There is not enough application or job-match data to generate personalized suggestions yet.']
  );
  return createTextPdf(lines);
}

const downloadStudentReport = async (req, res, next) => {
  try {
    const overview = await buildStudentOverview(req.user, 'all');
    const pdf = createCareerReport(overview);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="skillbridge-career-insights.pdf"');
    res.setHeader('Content-Length', pdf.length);
    return res.status(200).send(pdf);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getStudentOverview,
  getStudentApplicationHistory,
  downloadStudentReport,
  buildStudentOverview,
  getOverviewPipeline,
  getSkillGaps,
};
