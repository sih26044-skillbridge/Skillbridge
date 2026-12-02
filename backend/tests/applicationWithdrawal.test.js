const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const {
  Application,
  Job,
  MatchResult,
  Notification,
  RecruiterProfile,
  Resume,
  StudentProfile,
  StudentSkill,
} = require('../src/models');
const {
  withdrawApplication,
} = require('../src/controllers/applicationController');
const { getJobApplicants } = require('../src/controllers/jobController');

const PREDEFINED_REASON = 'I received another job offer.';
const OTHER_REASON = 'Other (please specify).';

function createApplicationRecord(status = 'Applied') {
  const studentUserId = new mongoose.Types.ObjectId();
  const studentProfileId = new mongoose.Types.ObjectId();
  const recruiterUserId = new mongoose.Types.ObjectId();
  const recruiterProfileId = new mongoose.Types.ObjectId();
  const jobId = new mongoose.Types.ObjectId();

  return {
    studentUserId,
    studentProfile: {
      _id: studentProfileId,
      fullName: 'Alex Student',
      user: { _id: studentUserId, username: 'alex' },
    },
    recruiterProfile: { _id: recruiterProfileId, user: recruiterUserId },
    record: {
      _id: new mongoose.Types.ObjectId(),
      status,
      statusNote: '',
      coverLetter: '',
      job: {
        _id: jobId,
        title: 'Frontend Engineer',
        companyName: 'SkillBridge',
        description: 'Build user interfaces.',
        location: 'Remote',
        jobType: 'Full-time',
        experienceLevel: 'Entry-level',
        requiredSkills: [],
        recruiter: { _id: recruiterProfileId, user: recruiterUserId, companyName: 'SkillBridge' },
      },
      studentProfile: {
        _id: studentProfileId,
        fullName: 'Alex Student',
        user: { _id: studentUserId, username: 'alex' },
      },
    },
  };
}

function createQuery(value) {
  return {
    populate() {
      return this;
    },
    sort() {
      return this;
    },
    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };
}

function createResponse() {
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

function installMocks(t, context) {
  const originals = {
    applicationFindOne: Application.findOne,
    applicationFindOneAndUpdate: Application.findOneAndUpdate,
    applicationFind: Application.find,
    applicationCountDocuments: Application.countDocuments,
    jobFindOne: Job.findOne,
    recruiterProfileFindOne: RecruiterProfile.findOne,
    studentProfileFindOne: StudentProfile.findOne,
    studentSkillFind: StudentSkill.find,
    resumeFindOne: Resume.findOne,
    matchResultFindOne: MatchResult.findOne,
    notificationFindOne: Notification.findOne,
    notificationCreate: Notification.create,
  };
  t.after(() => {
    Application.findOne = originals.applicationFindOne;
    Application.findOneAndUpdate = originals.applicationFindOneAndUpdate;
    Application.find = originals.applicationFind;
    Application.countDocuments = originals.applicationCountDocuments;
    Job.findOne = originals.jobFindOne;
    RecruiterProfile.findOne = originals.recruiterProfileFindOne;
    StudentProfile.findOne = originals.studentProfileFindOne;
    StudentSkill.find = originals.studentSkillFind;
    Resume.findOne = originals.resumeFindOne;
    MatchResult.findOne = originals.matchResultFindOne;
    Notification.findOne = originals.notificationFindOne;
    Notification.create = originals.notificationCreate;
  });

  const applications = [];
  StudentProfile.findOne = async ({ user }) =>
    String(user) === String(context.studentUserId) ? context.record.studentProfile : null;
  Application.findOne = (filter) => {
    const matchesOwner =
      String(filter.studentProfile) === String(context.record.studentProfile._id);
    return createQuery(matchesOwner ? context.record : null);
  };
  Application.findOneAndUpdate = async (filter, update) => {
    const isAllowedStatus = filter.status.$in.includes(context.record.status);
    const isOwner =
      String(filter.studentProfile) === String(context.record.studentProfile._id);
    if (!isAllowedStatus || !isOwner) return null;
    Object.assign(context.record, update.$set);
    context.record.updatedAt = new Date();
    return context.record;
  };
  Application.countDocuments = async () => 0;
  Application.find = () => createQuery([context.record]);
  Job.findOne = () => createQuery(context.record.job);
  RecruiterProfile.findOne = async () => context.recruiterProfile;
  StudentSkill.find = () => ({ populate: async () => [] });
  Resume.findOne = () => ({ sort: async () => null });
  MatchResult.findOne = async () => null;
  Notification.findOne = async () => null;
  Notification.create = async (data) => {
    applications.push(data);
    return { _id: new mongoose.Types.ObjectId(), ...data };
  };
  context.notifications = applications;
}

async function withdraw(context, body = {}, userId = context.studentUserId) {
  const response = createResponse();
  await withdrawApplication(
    {
      params: { id: String(context.record._id) },
      body,
      user: { _id: userId },
    },
    response,
    (error) => {
      throw error;
    }
  );
  return response;
}

test('a student can withdraw an active application and notify its recruiter', async (t) => {
  const context = createApplicationRecord();
  installMocks(t, context);

  const response = await withdraw(context, { withdrawal_reason: PREDEFINED_REASON });

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.status, 'Withdrawn');
  assert.equal(response.body.withdrawal_reason, PREDEFINED_REASON);
  assert.equal(response.body.withdrawal_details, '');
  assert.ok(response.body.withdrawn_at);
  assert.equal(context.notifications.length, 1);
  assert.equal(context.notifications[0].user, context.recruiterProfile.user);
  assert.equal(context.notifications[0].type, 'application_withdrawn');
  assert.match(context.notifications[0].message, /Alex Student has withdrawn their application for Frontend Engineer/);
  assert.match(context.notifications[0].message, /Reason: I received another job offer\./);
});

test('an Other reason requires and stores its custom details', async (t) => {
  const context = createApplicationRecord();
  installMocks(t, context);

  const response = await withdraw(context, {
    withdrawal_reason: OTHER_REASON,
    withdrawal_details: 'I need to relocate.',
  });

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.withdrawal_reason, OTHER_REASON);
  assert.equal(response.body.withdrawal_details, 'I need to relocate.');
  assert.match(context.notifications[0].message, /Reason: I need to relocate\./);
});

test('withdrawal requires a valid reason and Other details', async (t) => {
  const context = createApplicationRecord();
  installMocks(t, context);

  const missingReason = await withdraw(context);
  assert.equal(missingReason.statusCode, 400);
  assert.equal(context.record.status, 'Applied');

  const missingDetails = await withdraw(context, { withdrawal_reason: OTHER_REASON });
  assert.equal(missingDetails.statusCode, 400);
  assert.equal(context.record.status, 'Applied');
  assert.equal(context.notifications.length, 0);
});

test('withdrawal is rejected for another student, withdrawn applications, and final statuses', async (t) => {
  const context = createApplicationRecord();
  installMocks(t, context);

  const anotherStudent = await withdraw(
    context,
    { withdrawal_reason: PREDEFINED_REASON },
    new mongoose.Types.ObjectId()
  );
  assert.equal(anotherStudent.statusCode, 404);
  assert.equal(context.record.status, 'Applied');

  context.record.status = 'Withdrawn';
  const alreadyWithdrawn = await withdraw(context, { withdrawal_reason: PREDEFINED_REASON });
  assert.equal(alreadyWithdrawn.statusCode, 409);

  context.record.status = 'Selected';
  const selected = await withdraw(context, { withdrawal_reason: PREDEFINED_REASON });
  assert.equal(selected.statusCode, 409);

  context.record.status = 'Rejected';
  const rejected = await withdraw(context, { withdrawal_reason: PREDEFINED_REASON });
  assert.equal(rejected.statusCode, 409);
  assert.equal(context.notifications.length, 0);
});

test('recruiter applicant details retain the withdrawn reason and timestamp', async (t) => {
  const context = createApplicationRecord('Withdrawn');
  context.record.withdrawalReason = OTHER_REASON;
  context.record.withdrawalDetails = 'I need to relocate.';
  context.record.withdrawnAt = new Date('2025-03-01T10:00:00.000Z');
  installMocks(t, context);

  const response = createResponse();
  await getJobApplicants(
    {
      params: { id: String(context.record.job._id) },
      user: { _id: context.recruiterProfile.user },
    },
    response,
    (error) => {
      throw error;
    }
  );

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.applicants.length, 1);
  assert.equal(response.body.applicants[0].status, 'Withdrawn');
  assert.equal(response.body.applicants[0].withdrawal_reason, OTHER_REASON);
  assert.equal(response.body.applicants[0].withdrawal_details, 'I need to relocate.');
  assert.equal(response.body.applicants[0].withdrawn_at.toISOString(), '2025-03-01T10:00:00.000Z');
});
