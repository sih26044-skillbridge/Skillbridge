const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const {
  Application,
  Job,
  MatchResult,
  Notification,
  Resume,
  StudentProfile,
  StudentSkill,
  User,
} = require('../src/models');
const { createApplication } = require('../src/controllers/applicationController');

test('a student application notifies only the job recruiter with an applicant link', async (t) => {
  const studentUserId = new mongoose.Types.ObjectId();
  const recruiterUserId = new mongoose.Types.ObjectId();
  const adminUserId = new mongoose.Types.ObjectId();
  const applicationId = new mongoose.Types.ObjectId();
  const jobId = new mongoose.Types.ObjectId();
  const profile = {
    _id: new mongoose.Types.ObjectId(),
    fullName: 'Alex Student',
    user: { username: 'alex' },
  };
  const job = {
    _id: jobId,
    title: 'Frontend Engineer',
    companyName: 'SkillBridge',
    recruiter: { user: recruiterUserId, companyName: 'SkillBridge' },
    requiredSkills: [],
    isActive: true,
  };
  const notifications = [];
  const originals = {
    studentProfileFindOne: StudentProfile.findOne,
    jobFindOne: Job.findOne,
    applicationFindOne: Application.findOne,
    applicationCreate: Application.create,
    applicationCountDocuments: Application.countDocuments,
    studentSkillFind: StudentSkill.find,
    resumeFindOne: Resume.findOne,
    matchResultFindOne: MatchResult.findOne,
    notificationFindOne: Notification.findOne,
    notificationCreate: Notification.create,
    userFind: User.find,
  };

  t.after(() => {
    StudentProfile.findOne = originals.studentProfileFindOne;
    Job.findOne = originals.jobFindOne;
    Application.findOne = originals.applicationFindOne;
    Application.create = originals.applicationCreate;
    Application.countDocuments = originals.applicationCountDocuments;
    StudentSkill.find = originals.studentSkillFind;
    Resume.findOne = originals.resumeFindOne;
    MatchResult.findOne = originals.matchResultFindOne;
    Notification.findOne = originals.notificationFindOne;
    Notification.create = originals.notificationCreate;
    User.find = originals.userFind;
  });

  StudentProfile.findOne = async () => profile;
  Job.findOne = () => ({
    populate() {
      return this;
    },
    then(resolve, reject) {
      return Promise.resolve(job).then(resolve, reject);
    },
  });
  Application.findOne = async () => null;
  Application.create = async (data) => ({
    _id: applicationId,
    ...data,
  });
  Application.countDocuments = async () => 1;
  StudentSkill.find = () => ({ populate: async () => [] });
  Resume.findOne = () => ({ sort: async () => null });
  MatchResult.findOne = async () => null;
  Notification.findOne = async () => null;
  Notification.create = async (data) => {
    const notification = { _id: new mongoose.Types.ObjectId(), ...data };
    notifications.push(notification);
    return notification;
  };
  User.find = () => ({ select: async () => [{ _id: adminUserId }] });

  const response = {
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

  await createApplication(
    {
      user: { _id: studentUserId, username: 'alex' },
      body: { job_id: String(jobId) },
    },
    response,
    (error) => {
      throw error;
    }
  );
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(response.statusCode, 201);
  assert.equal(notifications.length, 3);

  const studentNotification = notifications.find(
    (notification) => String(notification.user) === String(studentUserId)
  );
  assert.ok(studentNotification);
  assert.equal(studentNotification.title, 'Application Submitted');
  assert.equal(
    studentNotification.message,
    'Your application for "Frontend Engineer" at SkillBridge has been submitted successfully.'
  );

  const recruiterNotification = notifications.find(
    (notification) => String(notification.user) === String(recruiterUserId)
  );
  assert.ok(recruiterNotification);
  assert.notEqual(String(recruiterNotification.user), String(studentUserId));
  assert.equal(recruiterNotification.title, 'New Application Received!');
  assert.equal(recruiterNotification.message, 'Alex Student has applied for Frontend Engineer.');
  assert.equal(
    recruiterNotification.linkUrl,
    `/recruiter/jobs/${jobId}/applicants`
  );
  assert.equal(recruiterNotification.eventKey, `recruiter_new_applicant:${applicationId}`);

  const adminNotification = notifications.find(
    (notification) => String(notification.user) === String(adminUserId)
  );
  assert.ok(adminNotification);
  assert.equal(adminNotification.type, 'admin_application_activity');
  assert.equal(adminNotification.title, 'New Application Activity');
  assert.equal(
    adminNotification.message,
    'A student submitted an application for "Frontend Engineer".'
  );
});

test('students cannot apply after a job deadline has passed', async (t) => {
  const originals = { studentProfileFindOne: StudentProfile.findOne, jobFindOne: Job.findOne };
  t.after(() => {
    StudentProfile.findOne = originals.studentProfileFindOne;
    Job.findOne = originals.jobFindOne;
  });

  StudentProfile.findOne = async () => ({ _id: new mongoose.Types.ObjectId() });
  Job.findOne = () => ({
    populate() { return this; },
    then(resolve, reject) {
      return Promise.resolve({
        _id: new mongoose.Types.ObjectId(),
        isActive: true,
        applicationDeadline: new Date(Date.now() - 1000),
      }).then(resolve, reject);
    },
  });

  const res = {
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
  await createApplication(
    { user: { _id: new mongoose.Types.ObjectId() }, body: { job_id: new mongoose.Types.ObjectId().toString() } },
    res,
    assert.fail
  );
  assert.equal(res.statusCode, 409);
  assert.match(res.body.detail, /expired/);
});
