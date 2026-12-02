const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const {
  Job,
  Notification,
  RecruiterProfile,
  StudentProfile,
  StudentSkill,
  User,
} = require('../src/models');
const { createJob } = require('../src/controllers/jobController');

test('publishing a job notifies active students whose preferred role matches', async (t) => {
  const recruiterUserId = new mongoose.Types.ObjectId();
  const studentUserId = new mongoose.Types.ObjectId();
  const adminUserId = new mongoose.Types.ObjectId();
  const recruiterProfile = {
    _id: new mongoose.Types.ObjectId(),
    companyName: 'Example Company',
  };
  const studentProfile = {
    _id: new mongoose.Types.ObjectId(),
    user: { _id: studentUserId },
    preferredRole: 'Software Engineer',
    degree: '',
    location: '',
  };
  const job = {
    _id: new mongoose.Types.ObjectId(),
    recruiter: recruiterProfile,
    title: 'Software Engineer',
    companyName: 'Example Company',
    description: 'Build software products.',
    location: 'Remote',
    jobType: 'Internship',
    experienceLevel: 'Entry-level',
    requiredSkills: [],
    isActive: true,
    createdAt: new Date('2026-12-01T10:00:00Z'),
    async populate() {
      return this;
    },
  };
  const notifications = [];
  const originals = {
    recruiterProfileFindOne: RecruiterProfile.findOne,
    jobCreate: Job.create,
    studentProfileFind: StudentProfile.find,
    studentSkillFind: StudentSkill.find,
    notificationFindOne: Notification.findOne,
    notificationCreate: Notification.create,
    notificationDeleteMany: Notification.deleteMany,
    userFind: User.find,
  };

  t.after(() => {
    RecruiterProfile.findOne = originals.recruiterProfileFindOne;
    Job.create = originals.jobCreate;
    StudentProfile.find = originals.studentProfileFind;
    StudentSkill.find = originals.studentSkillFind;
    Notification.findOne = originals.notificationFindOne;
    Notification.create = originals.notificationCreate;
    Notification.deleteMany = originals.notificationDeleteMany;
    User.find = originals.userFind;
  });

  RecruiterProfile.findOne = async () => recruiterProfile;
  Job.create = async () => job;
  StudentProfile.find = () => ({ populate: async () => [studentProfile] });
  StudentSkill.find = () => ({ populate: async () => [] });
  Notification.findOne = async () => null;
  Notification.create = async (data) => {
    notifications.push(data);
    return { _id: new mongoose.Types.ObjectId(), ...data };
  };
  Notification.deleteMany = async () => ({ deletedCount: 0 });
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

  await createJob(
    {
      user: { _id: recruiterUserId, username: 'recruiter' },
      body: { title: job.title, description: job.description, location: job.location },
    },
    response,
    (error) => {
      throw error;
    }
  );
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(response.statusCode, 201);
  const matchNotification = notifications.find(
    (notification) => String(notification.user) === String(studentUserId)
  );
  assert.ok(matchNotification);
  assert.equal(matchNotification.type, 'job_match');
  assert.equal(matchNotification.title, 'New Opportunity');
  assert.match(matchNotification.message, /Software Engineer/);
  assert.equal(matchNotification.linkUrl, `/jobs/${job._id}`);

  const adminNotification = notifications.find(
    (notification) => String(notification.user) === String(adminUserId)
  );
  assert.ok(adminNotification);
  assert.equal(adminNotification.type, 'admin_job_posted');
  assert.equal(adminNotification.title, 'New Job Posted');
});
