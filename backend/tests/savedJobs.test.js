const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { Application, Job, MatchResult, SavedJob, StudentProfile } = require('../src/models');
const {
  saveJob,
  getSavedJobs,
  removeSavedJob,
  checkSavedJob,
  getSavedJobStats,
} = require('../src/controllers/savedJobController');

function response() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function query(value) {
  return {
    populate() { return this; },
    sort() { return this; },
    skip() { return this; },
    limit() { return this; },
    select() { return this; },
    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };
}

function mockModels(t, mocks) {
  const originals = Object.entries(mocks).map(([name, mock]) => ({
    name,
    model: mock.model,
    property: mock.property,
    original: mock.model[mock.property],
  }));
  t.after(() => originals.forEach(({ model, property, original }) => {
    model[property] = original;
  }));
  Object.values(mocks).forEach(({ model, property, value }) => {
    model[property] = value;
  });
}

test('SavedJob uses timestamps and a unique student/job index', () => {
  assert.equal(SavedJob.schema.options.timestamps, true);
  assert.ok(SavedJob.schema.indexes().some(
    ([keys, options]) => keys.studentProfile === 1 && keys.job === 1 && options.unique
  ));
});

test('save validates active jobs and treats duplicate bookmarks idempotently', async (t) => {
  const userId = new mongoose.Types.ObjectId();
  const profileId = new mongoose.Types.ObjectId();
  const jobId = new mongoose.Types.ObjectId();
  const bookmark = { _id: new mongoose.Types.ObjectId(), savedAt: new Date() };
  let job = { _id: jobId, isActive: true, applicationDeadline: null };
  let existing = null;
  let creates = 0;
  mockModels(t, {
    profile: { model: StudentProfile, property: 'findOne', value: async () => ({ _id: profileId }) },
    createProfile: { model: StudentProfile, property: 'create', value: assert.fail },
    findJob: { model: Job, property: 'findById', value: async () => job },
    findSaved: { model: SavedJob, property: 'findOne', value: async () => existing },
    createSaved: {
      model: SavedJob,
      property: 'create',
      value: async () => {
        creates += 1;
        return bookmark;
      },
    },
  });

  const invalid = response();
  await saveJob({ body: {}, user: { _id: userId } }, invalid, assert.fail);
  assert.equal(invalid.statusCode, 400);

  job = { ...job, isActive: false };
  const inactive = response();
  await saveJob({ body: { job_id: jobId.toString() }, user: { _id: userId } }, inactive, assert.fail);
  assert.equal(inactive.statusCode, 409);

  job = { _id: jobId, isActive: true, applicationDeadline: new Date(Date.now() - 1000) };
  const expired = response();
  await saveJob({ body: { job_id: jobId.toString() }, user: { _id: userId } }, expired, assert.fail);
  assert.equal(expired.statusCode, 409);

  job = { _id: jobId, isActive: true, applicationDeadline: null };
  const created = response();
  await saveJob({ body: { job_id: jobId.toString() }, user: { _id: userId, username: 'student' } }, created, assert.fail);
  assert.equal(created.statusCode, 201);
  assert.equal(creates, 1);

  existing = bookmark;
  const duplicate = response();
  await saveJob({ body: { job_id: jobId.toString() }, user: { _id: userId } }, duplicate, assert.fail);
  assert.equal(duplicate.statusCode, 200);
  assert.equal(duplicate.body.already_saved, true);
  assert.equal(creates, 1);
});

test('saved jobs pagination is scoped and includes application and match records', async (t) => {
  const profileId = new mongoose.Types.ObjectId();
  const jobId = new mongoose.Types.ObjectId();
  let paginationQuery;
  mockModels(t, {
    profile: { model: StudentProfile, property: 'findOne', value: async () => ({ _id: profileId }) },
    findSaved: {
      model: SavedJob,
      property: 'find',
      value: (filter) => {
        paginationQuery = filter;
        return query([{ _id: new mongoose.Types.ObjectId(), job: jobId, savedAt: new Date() }]);
      },
    },
    countSaved: { model: SavedJob, property: 'countDocuments', value: async () => 1 },
    findJobs: { model: Job, property: 'find', value: () => query([{
      _id: jobId,
      title: 'Engineer',
      companyName: 'Example',
      isActive: true,
      requiredSkills: [{ name: 'JavaScript' }],
    }]) },
    findApplications: {
      model: Application,
      property: 'find',
      value: () => query([{ job: jobId, status: 'Withdrawn' }]),
    },
    findMatches: {
      model: MatchResult,
      property: 'find',
      value: () => query([{ job: jobId, matchScore: 82 }]),
    },
  });

  const res = response();
  await getSavedJobs({ user: { _id: new mongoose.Types.ObjectId() }, query: { page: '2', limit: '5' } }, res, assert.fail);
  assert.equal(paginationQuery.studentProfile, profileId);
  assert.deepEqual(res.body.pagination, { page: 2, limit: 5, total: 1, total_pages: 1 });
  assert.equal(res.body.results[0].has_applied, true);
  assert.equal(res.body.results[0].application_status, 'Withdrawn');
  assert.equal(res.body.results[0].match_score, 82);
  assert.deepEqual(res.body.results[0].job.required_skills, ['JavaScript']);
});

test('statistics count stored bookmarks and actual active, applied, and expiring records', async (t) => {
  const profileId = new mongoose.Types.ObjectId();
  const activeJobId = new mongoose.Types.ObjectId();
  const deletedJobId = new mongoose.Types.ObjectId();
  const savedRecords = [
    { job: activeJobId },
    { job: new mongoose.Types.ObjectId() },
    { job: new mongoose.Types.ObjectId() },
    { job: deletedJobId },
  ];
  mockModels(t, {
    profile: { model: StudentProfile, property: 'findOne', value: async () => ({ _id: profileId }) },
    findSaved: { model: SavedJob, property: 'find', value: async () => savedRecords },
    findJobs: {
      model: Job,
      property: 'find',
      value: () => query([
        { _id: activeJobId, isActive: true, applicationDeadline: new Date(Date.now() + 2 * 86400000) },
        { _id: savedRecords[1].job, isActive: false, applicationDeadline: null },
        { _id: savedRecords[2].job, isActive: true, applicationDeadline: new Date(Date.now() - 1000) },
      ]),
    },
    findApplications: { model: Application, property: 'find', value: () => query([{ job: activeJobId }]) },
  });

  const res = response();
  await getSavedJobStats({ user: { _id: new mongoose.Types.ObjectId() } }, res, assert.fail);
  assert.deepEqual(res.body, { total_saved: 4, active: 1, already_applied: 1, expiring_soon: 1 });
});

test('check and removal operations are scoped to the current student', async (t) => {
  const profileId = new mongoose.Types.ObjectId();
  const jobId = new mongoose.Types.ObjectId().toString();
  let checkFilter;
  let removeFilter;
  mockModels(t, {
    profile: { model: StudentProfile, property: 'findOne', value: async () => ({ _id: profileId }) },
    check: {
      model: SavedJob,
      property: 'exists',
      value: async (filter) => {
        checkFilter = filter;
        return { _id: new mongoose.Types.ObjectId() };
      },
    },
    remove: {
      model: SavedJob,
      property: 'findOneAndDelete',
      value: async (filter) => {
        removeFilter = filter;
        return null;
      },
    },
  });

  const checkResponse = response();
  await checkSavedJob({ params: { jobId }, user: { _id: new mongoose.Types.ObjectId() } }, checkResponse, assert.fail);
  assert.deepEqual(checkFilter, { studentProfile: profileId, job: jobId });
  assert.equal(checkResponse.body.is_saved, true);

  const removeResponse = response();
  await removeSavedJob({ params: { jobId }, user: { _id: new mongoose.Types.ObjectId() } }, removeResponse, assert.fail);
  assert.deepEqual(removeFilter, { studentProfile: profileId, job: jobId });
  assert.equal(removeResponse.statusCode, 404);
});
