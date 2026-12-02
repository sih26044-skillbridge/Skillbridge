const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const {
  Application,
  MatchResult,
  Notification,
  RecruiterProfile,
  Resume,
  StudentSkill,
  User,
} = require('../src/models');
const { updateStatus } = require('../src/controllers/applicationController');

test('shortlist, rejection, and interview updates notify the owning student', async (t) => {
  const recruiterUserId = new mongoose.Types.ObjectId();
  const studentUserId = new mongoose.Types.ObjectId();
  const recruiterProfile = { _id: new mongoose.Types.ObjectId() };
  const studentProfile = {
    _id: new mongoose.Types.ObjectId(),
    fullName: 'Sample Student',
    user: { _id: studentUserId, username: 'student' },
  };
  const job = {
    _id: new mongoose.Types.ObjectId(),
    recruiter: recruiterProfile._id,
    title: 'Software Engineer',
    companyName: 'Example Company',
    requiredSkills: [],
  };
  const application = {
    _id: new mongoose.Types.ObjectId(),
    job,
    studentProfile,
    status: 'Applied',
    statusNote: '',
    coverLetter: '',
  };
  const notifications = [];
  const originals = {
    recruiterProfileFindOne: RecruiterProfile.findOne,
    applicationFindById: Application.findById,
    applicationFindOneAndUpdate: Application.findOneAndUpdate,
    applicationCountDocuments: Application.countDocuments,
    studentSkillFind: StudentSkill.find,
    resumeFindOne: Resume.findOne,
    matchResultFindOne: MatchResult.findOne,
    notificationFindOne: Notification.findOne,
    notificationCreate: Notification.create,
    userFind: User.find,
  };

  t.after(() => {
    RecruiterProfile.findOne = originals.recruiterProfileFindOne;
    Application.findById = originals.applicationFindById;
    Application.findOneAndUpdate = originals.applicationFindOneAndUpdate;
    Application.countDocuments = originals.applicationCountDocuments;
    StudentSkill.find = originals.studentSkillFind;
    Resume.findOne = originals.resumeFindOne;
    MatchResult.findOne = originals.matchResultFindOne;
    Notification.findOne = originals.notificationFindOne;
    Notification.create = originals.notificationCreate;
    User.find = originals.userFind;
  });

  RecruiterProfile.findOne = async () => recruiterProfile;
  Application.findById = () => ({
    populate() {
      return this;
    },
    then(resolve, reject) {
      return Promise.resolve(application).then(resolve, reject);
    },
  });
  Application.findOneAndUpdate = async (_filter, update) => ({
    ...application,
    ...update.$set,
    updatedAt: new Date(),
  });
  Application.countDocuments = async () => 1;
  StudentSkill.find = () => ({ populate: async () => [] });
  Resume.findOne = () => ({ sort: async () => null });
  MatchResult.findOne = async () => null;
  Notification.findOne = async () => null;
  Notification.create = async (data) => {
    notifications.push(data);
    return { _id: new mongoose.Types.ObjectId(), ...data };
  };
  User.find = () => ({ select: async () => [] });

  const expectedStatuses = [
    { requested: 'Shortlisted', title: 'Application Status: Shortlisted' },
    { requested: 'Rejected', title: 'Application Update — Not Selected' },
    { requested: 'Interview_Scheduled', title: 'Application Status: Interview Scheduled' },
  ];

  for (const { requested, title } of expectedStatuses) {
    application.status = 'Applied';
    const response = {
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };

    await updateStatus(
      {
        params: { id: String(application._id) },
        body: { status: requested },
        user: { _id: recruiterUserId },
      },
      response,
      (error) => {
        throw error;
      }
    );

    assert.equal(response.statusCode, 200);
    const notification = notifications[notifications.length - 1];
    assert.equal(String(notification.userId || notification.user), String(studentUserId));
    assert.equal(notification.type, 'application_status');
    assert.equal(notification.title, title);
  }
});
