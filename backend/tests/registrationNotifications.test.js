const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const {
  Job,
  Notification,
  RecruiterProfile,
  Resume,
  StudentProfile,
  StudentSkill,
  User,
} = require('../src/models');
const { register } = require('../src/controllers/authController');

test('student and recruiter registrations generate privacy-conscious admin notifications', async (t) => {
  const adminUserId = new mongoose.Types.ObjectId();
  const notifications = [];
  let createdUser;
  let studentProfile;
  let recruiterProfile;
  const originalSecret = process.env.JWT_SECRET;
  const originals = {
    bcryptHash: bcrypt.hash,
    userFindOne: User.findOne,
    userCreate: User.create,
    userFind: User.find,
    studentProfileCreate: StudentProfile.create,
    studentProfileFindOne: StudentProfile.findOne,
    recruiterProfileCreate: RecruiterProfile.create,
    recruiterProfileFindOne: RecruiterProfile.findOne,
    studentSkillFind: StudentSkill.find,
    resumeCountDocuments: Resume.countDocuments,
    jobCountDocuments: Job.countDocuments,
    notificationFindOne: Notification.findOne,
    notificationCreate: Notification.create,
  };

  t.after(() => {
    bcrypt.hash = originals.bcryptHash;
    User.findOne = originals.userFindOne;
    User.create = originals.userCreate;
    User.find = originals.userFind;
    StudentProfile.create = originals.studentProfileCreate;
    StudentProfile.findOne = originals.studentProfileFindOne;
    RecruiterProfile.create = originals.recruiterProfileCreate;
    RecruiterProfile.findOne = originals.recruiterProfileFindOne;
    StudentSkill.find = originals.studentSkillFind;
    Resume.countDocuments = originals.resumeCountDocuments;
    Job.countDocuments = originals.jobCountDocuments;
    Notification.findOne = originals.notificationFindOne;
    Notification.create = originals.notificationCreate;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  process.env.JWT_SECRET = 'notification-test-secret';
  bcrypt.hash = async () => 'hashed-password';
  User.findOne = async () => null;
  User.create = async (data) => {
    createdUser = {
      _id: new mongoose.Types.ObjectId(),
      isStaff: false,
      ...data,
    };
    return createdUser;
  };
  User.find = () => ({ select: async () => [{ _id: adminUserId }] });
  StudentProfile.create = async (data) => {
    studentProfile = {
      _id: new mongoose.Types.ObjectId(),
      fullName: data.fullName,
      user: data.user,
    };
    return studentProfile;
  };
  StudentProfile.findOne = async () => studentProfile;
  RecruiterProfile.create = async (data) => {
    recruiterProfile = {
      _id: new mongoose.Types.ObjectId(),
      companyName: data.companyName,
      user: data.user,
    };
    return recruiterProfile;
  };
  RecruiterProfile.findOne = async () => recruiterProfile;
  StudentSkill.find = () => ({ populate: async () => [] });
  Resume.countDocuments = async () => 0;
  Job.countDocuments = async () => 0;
  Notification.findOne = async () => null;
  Notification.create = async (data) => {
    notifications.push(data);
    return { _id: new mongoose.Types.ObjectId(), ...data };
  };

  for (const role of ['student', 'recruiter']) {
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
    await register(
      {
        body: {
          username: `${role}-account`,
          email: `${role}@example.test`,
          password: 'secure-password',
          role,
        },
      },
      response,
      (error) => {
        throw error;
      }
    );
    assert.equal(response.statusCode, 201);
  }
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(notifications.length, 2);
  assert.deepEqual(
    notifications.map((notification) => notification.type).sort(),
    ['admin_recruiter_registered', 'admin_student_registered']
  );
  assert.ok(notifications.every((notification) => String(notification.user) === String(adminUserId)));
  assert.ok(notifications.every((notification) => !notification.message.includes('@')));
  assert.ok(notifications.every((notification) => !notification.message.includes('secure-password')));
});
