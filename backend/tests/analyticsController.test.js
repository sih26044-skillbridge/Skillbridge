const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const {
  Application,
  MatchResult,
  StudentProfile,
  StudentSkill,
} = require('../src/models');
const analyticsRouter = require('../src/routes/analytics');
const { verifyToken } = require('../src/middleware/auth');
const {
  buildStudentOverview,
  downloadStudentReport,
  getOverviewPipeline,
  getStudentApplicationHistory,
  getStudentOverview,
} = require('../src/controllers/analyticsController');
const { requireStudent } = require('../src/middleware/roles');

const PROFILE_ID = new mongoose.Types.ObjectId();
const USER_ID = new mongoose.Types.ObjectId();
const USER = { _id: USER_ID, username: 'student-user', role: 'student' };

function createResponse() {
  return {
    statusCode: null,
    body: null,
    headers: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
    },
    send(body) {
      this.body = body;
      return this;
    },
  };
}

function installAnalyticsMocks(t, context) {
  const originals = {
    applicationAggregate: Application.aggregate,
    studentProfileFindOne: StudentProfile.findOne,
    studentSkillFind: StudentSkill.find,
    matchResultFind: MatchResult.find,
  };
  t.after(() => {
    Application.aggregate = originals.applicationAggregate;
    StudentProfile.findOne = originals.studentProfileFindOne;
    StudentSkill.find = originals.studentSkillFind;
    MatchResult.find = originals.matchResultFind;
  });

  StudentProfile.findOne = (filter) => {
    context.profileFilter = filter;
    return {
      select() {
        return this;
      },
      lean: async () => context.profile,
    };
  };
  Application.aggregate = async (pipeline) => {
    context.applicationPipeline = pipeline;
    return context.aggregateResult;
  };
  StudentSkill.find = (filter) => {
    context.studentSkillFilter = filter;
    return {
      populate() {
        return this;
      },
      lean: async () => context.skillRows || [],
    };
  };
  MatchResult.find = (filter) => {
    context.matchResultFilter = filter;
    return {
      populate() {
        return this;
      },
      select() {
        return this;
      },
      lean: async () => context.matchResults || [],
    };
  };
}

function makeOverviewFixture() {
  const firstJobId = new mongoose.Types.ObjectId();
  const secondJobId = new mongoose.Types.ObjectId();
  const month = new Date().toISOString().slice(0, 7);
  return {
    profile: { _id: PROFILE_ID, fullName: 'Sample Student' },
    aggregateResult: [{
      statusCounts: [
        { _id: 'Applied', count: 3 },
        { _id: 'Under Review', count: 1 },
        { _id: 'Shortlisted', count: 1 },
        { _id: 'Interview Scheduled', count: 1 },
        { _id: 'Selected', count: 1 },
        { _id: 'Rejected', count: 0 },
        { _id: 'Withdrawn', count: 1 },
      ],
      jobRoles: [{
        _id: 'Python Developer',
        totalApplications: 3,
        shortlistedApplications: 1,
        selectedApplications: 1,
      }],
      applicationActivity: [{ _id: month, count: 3 }],
      statusActivity: [
        { _id: { date: month, status: 'Shortlisted' }, count: 1 },
        { _id: { date: month, status: 'Interview Scheduled' }, count: 1 },
        { _id: { date: month, status: 'Selected' }, count: 1 },
      ],
    }],
    skillRows: [{ skill: { name: 'Python' } }, { skill: { name: 'SQL' } }],
    matchResults: [
      {
        job: {
          _id: firstJobId,
          requiredSkills: [{ name: 'React' }, { name: 'React' }, { name: 'Java' }],
        },
        missingSkills: ['React', 'React', 'Java', 'Python'],
        matchScore: 70,
      },
      {
        job: {
          _id: firstJobId,
          requiredSkills: [{ name: 'React' }],
        },
        missingSkills: ['React'],
        matchScore: 95,
      },
      {
        job: {
          _id: secondJobId,
          requiredSkills: [{ name: 'React' }],
        },
        missingSkills: ['React'],
        matchScore: 50,
      },
    ],
  };
}

test('overview calculates current statuses, rates, roles, and unique per-job skill gaps', async (t) => {
  const context = makeOverviewFixture();
  installAnalyticsMocks(t, context);

  const overview = await buildStudentOverview(USER, 'all');

  assert.deepEqual(context.profileFilter, { user: USER_ID });
  assert.equal(context.applicationPipeline[0].$match.studentProfile, PROFILE_ID);
  assert.equal(overview.statistics.total_applications, 8);
  assert.equal(overview.statistics.active_applications, 6);
  assert.equal(overview.statistics.withdrawn_applications, 1);
  assert.equal(overview.success_rates.shortlisting_rate, 12.5);
  assert.equal(overview.success_rates.interview_rate, 12.5);
  assert.equal(overview.success_rates.selection_rate, 12.5);
  assert.equal(overview.distribution.reduce((total, item) => total + item.count, 0), 8);
  assert.deepEqual(overview.job_roles[0], {
    role: 'Python Developer',
    total_applications: 3,
    shortlisted_applications: 1,
    selected_applications: 1,
  });
  assert.deepEqual(overview.skills.available, ['Python', 'SQL']);
  assert.deepEqual(overview.skills.missing[0], {
    name: 'React',
    jobs_requiring: 2,
    average_match_score: 60,
  });
  assert.equal(overview.skills.missing.find((skill) => skill.name === 'Python'), undefined);
  assert.ok(overview.trends.points.some((point) => point.applications === 3));
});

test('a student with no applications and no recommendations gets safe zero analytics', async (t) => {
  const context = {
    profile: { _id: PROFILE_ID, fullName: 'Sample Student' },
    aggregateResult: [{
      statusCounts: [],
      jobRoles: [],
      applicationActivity: [],
      statusActivity: [],
    }],
    skillRows: [],
    matchResults: [],
  };
  installAnalyticsMocks(t, context);

  const response = createResponse();
  await getStudentOverview(
    { query: { range: '30d' }, user: USER },
    response,
    (error) => { throw error; }
  );

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.statistics.total_applications, 0);
  assert.equal(response.body.success_rates.selection_rate, 0);
  assert.deepEqual(response.body.skills.missing, []);
  assert.equal(response.body.skills.matched_jobs_count, 0);
  assert.deepEqual(response.body.career_suggestions, []);
  assert.equal(response.body.student_name, 'Sample Student');
});

test('date filters validate supported ranges and apply an actual cutoff', () => {
  const now = new Date('2026-12-02T10:00:00.000Z');
  for (const range of ['7d', '30d', '3m', '6m']) {
    const pipeline = getOverviewPipeline(PROFILE_ID, range, now);
    const match = pipeline[1].$facet.applicationActivity[0].$match.appliedAt;
    assert.ok(match.$gte instanceof Date);
    assert.ok(match.$gte < now);
    assert.ok(pipeline[1].$facet.statusActivity[0].$match.statusUpdatedAt.$gte instanceof Date);
  }
  const allTimePipeline = getOverviewPipeline(PROFILE_ID, 'all', now);
  assert.equal(allTimePipeline[1].$facet.applicationActivity[0].$match.appliedAt.$gte, undefined);
});

test('overview rejects invalid date ranges before querying data', async (t) => {
  const context = { profile: null, aggregateResult: [], skillRows: [], matchResults: [] };
  installAnalyticsMocks(t, context);

  const response = createResponse();
  await getStudentOverview(
    { query: { range: 'forever' }, user: USER },
    response,
    (error) => { throw error; }
  );
  assert.equal(response.statusCode, 400);
  assert.equal(context.applicationPipeline, undefined);
});

test('application history validates filters, scopes to the signed-in profile, and paginates', async (t) => {
  const context = {
    profile: { _id: PROFILE_ID },
    aggregateResult: [{
      metadata: [{ total: 11 }],
      applications: [{
        _id: new mongoose.Types.ObjectId(),
        job_id: new mongoose.Types.ObjectId(),
        job_title: 'Frontend Developer',
        company_name: 'SkillBridge',
        appliedAt: new Date('2026-11-20T10:00:00.000Z'),
        status: 'Shortlisted',
        statusUpdatedAt: new Date('2026-11-25T10:00:00.000Z'),
      }],
    }],
    matchResults: [{ job: null, matchScore: 88 }],
  };
  installAnalyticsMocks(t, context);

  const response = createResponse();
  await getStudentApplicationHistory(
    {
      query: {
        page: '2',
        limit: '5',
        search: 'front (end)',
        status: 'Shortlisted',
        sort: 'asc',
      },
      user: USER,
    },
    response,
    (error) => { throw error; }
  );

  assert.equal(response.statusCode, 200);
  assert.deepEqual(context.applicationPipeline[0].$match, {
    studentProfile: PROFILE_ID,
    status: 'Shortlisted',
  });
  assert.equal(context.applicationPipeline[4].$sort.appliedAt, 1);
  const regex = context.applicationPipeline.find((stage) => stage.$match?.$or)?.$match.$or[0]['job.title'];
  assert.equal(regex instanceof RegExp, true);
  assert.equal(regex.source, 'front \\(end\\)');
  assert.deepEqual(response.body.pagination, { page: 2, limit: 5, total: 11, total_pages: 3 });
  assert.equal(response.body.applications[0].status, 'Shortlisted');
  assert.equal(context.matchResultFilter.studentProfile, PROFILE_ID);
});

test('history rejects malformed filters and student-only middleware denies other roles', async () => {
  const response = createResponse();
  await getStudentApplicationHistory(
    { query: { limit: '500' }, user: USER },
    response,
    (error) => { throw error; }
  );
  assert.equal(response.statusCode, 400);

  const unauthorized = createResponse();
  let nextCalled = false;
  requireStudent(
    { user: { role: 'recruiter' } },
    unauthorized,
    () => { nextCalled = true; }
  );
  assert.equal(unauthorized.statusCode, 403);
  assert.equal(nextCalled, false);

  const routeMiddleware = analyticsRouter.stack
    .filter((layer) => !layer.route)
    .map((layer) => layer.handle);
  assert.deepEqual(routeMiddleware, [verifyToken, requireStudent]);
  assert.equal(
    analyticsRouter.stack.filter((layer) => layer.route).every((layer) => layer.route.methods.get),
    true
  );
});

test('report download returns a PDF containing only the authenticated student report data', async (t) => {
  const context = makeOverviewFixture();
  installAnalyticsMocks(t, context);

  const response = createResponse();
  await downloadStudentReport(
    { user: USER },
    response,
    (error) => { throw error; }
  );

  assert.equal(response.statusCode, 200);
  assert.equal(response.headers['Content-Type'], 'application/pdf');
  assert.match(response.headers['Content-Disposition'], /skillbridge-career-insights\.pdf/);
  const contents = response.body.toString('ascii');
  assert.match(contents, /Student: Sample Student/);
  assert.match(contents, /Total Applications Submitted: 8/);
  assert.match(contents, /Shortlisting Rate: 12.5%/);
  assert.match(contents, /Python Developer/);
  assert.match(contents, /React: missing; required by 2 matched active job/);
  assert.match(contents, /PERSONALIZED CAREER SUGGESTIONS/);
});
