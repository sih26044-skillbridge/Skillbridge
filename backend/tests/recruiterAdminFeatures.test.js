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
  Skill,
  StudentProfile,
  StudentSkill,
  User,
} = require('../src/models');
const { updateStatus } = require('../src/controllers/applicationController');
const { formatJob } = require('../src/controllers/jobController');
const { getRecruiterAnalytics } = require('../src/controllers/recruiterController');
const {
  toggleUserActive,
  updateUserRole,
  createAdminSkill,
  sendAnnouncement,
  downloadPlatformReport,
} = require('../src/controllers/adminController');

const createResponse = () => ({
  statusCode: null,
  body: null,
  headers: {},
  setHeader(key, val) {
    this.headers[key.toLowerCase()] = val;
  },
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
  send(body) {
    this.body = body;
    return this;
  },
});

test('admin cannot suspend or demote their own account', async () => {
  const adminId = new mongoose.Types.ObjectId();

  const toggleRes = createResponse();
  await toggleUserActive(
    { user: { _id: adminId }, params: { id: adminId.toString() } },
    toggleRes,
    assert.fail
  );
  assert.equal(toggleRes.statusCode, 400);

  const roleRes = createResponse();
  await updateUserRole(
    { user: { _id: adminId }, params: { id: adminId.toString() }, body: { role: 'student' } },
    roleRes,
    assert.fail
  );
  assert.equal(roleRes.statusCode, 400);
});

test('admin can toggle user active state for another user', async (t) => {
  const adminId = new mongoose.Types.ObjectId();
  const targetId = new mongoose.Types.ObjectId();
  const targetUser = {
    _id: targetId,
    username: 'candidate1',
    isActive: true,
    saveCalled: false,
    async save() {
      this.saveCalled = true;
    },
  };
  const origFindById = User.findById;
  t.after(() => {
    User.findById = origFindById;
  });
  User.findById = async () => targetUser;

  const res = createResponse();
  await toggleUserActive(
    { user: { _id: adminId }, params: { id: targetId.toString() } },
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 200);
  assert.equal(targetUser.isActive, false);
  assert.equal(targetUser.saveCalled, true);
  assert.equal(res.body.is_active, false);
});

test('admin skill creation rejects case-insensitive duplicates and saves new skill', async (t) => {
  const origFindOne = Skill.findOne;
  const origCreate = Skill.create;
  t.after(() => {
    Skill.findOne = origFindOne;
    Skill.create = origCreate;
  });

  Skill.findOne = async () => ({ _id: new mongoose.Types.ObjectId(), name: 'Python' });
  Skill.create = assert.fail;
  const dupRes = createResponse();
  await createAdminSkill({ body: { name: 'python', category: 'General' } }, dupRes, assert.fail);
  assert.equal(dupRes.statusCode, 400);

  Skill.findOne = async () => null;
  Skill.create = async (data) => ({
    _id: new mongoose.Types.ObjectId(),
    ...data,
    createdAt: new Date(),
  });
  const okRes = createResponse();
  await createAdminSkill({ body: { name: 'FastAPI', category: 'Backend' } }, okRes, assert.fail);
  assert.equal(okRes.statusCode, 201);
  assert.equal(okRes.body.name, 'FastAPI');
  assert.equal(okRes.body.category, 'Backend');
});

test('admin announcement sends notifications to targeted active accounts', async (t) => {
  const origUserFind = User.find;
  const origInsertMany = Notification.insertMany;
  let insertedDocs = [];
  t.after(() => {
    User.find = origUserFind;
    Notification.insertMany = origInsertMany;
  });

  const u1 = new mongoose.Types.ObjectId();
  const u2 = new mongoose.Types.ObjectId();
  User.find = () => ({ select: async () => [{ _id: u1 }, { _id: u2 }] });
  Notification.insertMany = async (docs) => {
    insertedDocs = docs;
    return docs;
  };

  const res = createResponse();
  await sendAnnouncement(
    {
      body: {
        target_role: 'student',
        title: 'Placement Drive',
        message: 'Register before Friday.',
        link_url: '/jobs',
      },
    },
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.sent_count, 2);
  assert.equal(insertedDocs.length, 2);
  assert.equal(insertedDocs[0].title, 'Placement Drive');
  assert.equal(insertedDocs[0].linkUrl, '/jobs');
});

test('admin PDF report generates valid PDF payload', async (t) => {
  const orig = {
    userCount: User.countDocuments,
    studentCount: StudentProfile.countDocuments,
    recruiterCount: RecruiterProfile.countDocuments,
    jobCount: Job.countDocuments,
    appCount: Application.countDocuments,
    resumeCount: Resume.countDocuments,
    skillCount: Skill.countDocuments,
    appAgg: Application.aggregate,
  };
  t.after(() => {
    User.countDocuments = orig.userCount;
    StudentProfile.countDocuments = orig.studentCount;
    RecruiterProfile.countDocuments = orig.recruiterCount;
    Job.countDocuments = orig.jobCount;
    Application.countDocuments = orig.appCount;
    Resume.countDocuments = orig.resumeCount;
    Skill.countDocuments = orig.skillCount;
    Application.aggregate = orig.appAgg;
  });

  User.countDocuments = async () => 12;
  StudentProfile.countDocuments = async () => 8;
  RecruiterProfile.countDocuments = async () => 3;
  Job.countDocuments = async () => 5;
  Application.countDocuments = async () => 9;
  Resume.countDocuments = async () => 6;
  Skill.countDocuments = async () => 25;
  Application.aggregate = async () => [{ _id: 'Shortlisted', count: 3 }];

  const res = createResponse();
  await downloadPlatformReport({}, res, assert.fail);

  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['content-type'], 'application/pdf');
  assert.ok(Buffer.isBuffer(res.body));
  assert.ok(res.body.toString('utf8').startsWith('%PDF-1.4'));
});

test('recruiter analytics computes pipeline breakdown and average match score', async (t) => {
  const recruiterUserId = new mongoose.Types.ObjectId();
  const recruiterId = new mongoose.Types.ObjectId();
  const jobId = new mongoose.Types.ObjectId();
  const studentId = new mongoose.Types.ObjectId();

  const orig = {
    recruiterFindOne: RecruiterProfile.findOne,
    jobFind: Job.find,
    appFind: Application.find,
    ssFind: StudentSkill.find,
  };
  t.after(() => {
    RecruiterProfile.findOne = orig.recruiterFindOne;
    Job.find = orig.jobFind;
    Application.find = orig.appFind;
    StudentSkill.find = orig.ssFind;
  });

  RecruiterProfile.findOne = async () => ({ _id: recruiterId });
  Job.find = () => ({
    populate() {
      return this;
    },
    sort: async () => [
      {
        _id: jobId,
        title: 'Backend Engineer',
        isActive: true,
        requiredSkills: [{ name: 'Node.js' }, { name: 'MongoDB' }],
      },
    ],
  });
  Application.find = () => ({
    select: async () => [
      { job: jobId, studentProfile: studentId, status: 'Shortlisted' },
    ],
  });
  StudentSkill.find = () => ({
    populate: async () => [{ studentProfile: studentId, skill: { name: 'Node.js' } }],
  });

  const res = createResponse();
  await getRecruiterAnalytics({ user: { _id: recruiterUserId } }, res, assert.fail);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.summary.total_jobs, 1);
  assert.equal(res.body.summary.shortlisted_or_further, 1);
  assert.equal(res.body.summary.average_match_score, 50);
});

test('recruiter status update persists structured interview details and includes them in notification', async (t) => {
  const recruiterUserId = new mongoose.Types.ObjectId();
  const studentUserId = new mongoose.Types.ObjectId();
  const recruiterProfile = { _id: new mongoose.Types.ObjectId() };
  const studentProfile = {
    _id: new mongoose.Types.ObjectId(),
    fullName: 'Asha',
    user: { _id: studentUserId, username: 'asha' },
  };
  const job = {
    _id: new mongoose.Types.ObjectId(),
    recruiter: recruiterProfile._id,
    title: 'Frontend Dev',
    companyName: 'Acme Corp',
    requiredSkills: [],
  };
  const application = {
    _id: new mongoose.Types.ObjectId(),
    job,
    studentProfile,
    status: 'Shortlisted',
    statusNote: '',
    interviewDetails: null,
    coverLetter: '',
  };

  let createdNotification = null;
  const orig = {
    recruiterFindOne: RecruiterProfile.findOne,
    appFindById: Application.findById,
    appFindOneAndUpdate: Application.findOneAndUpdate,
    appCount: Application.countDocuments,
    ssFind: StudentSkill.find,
    resumeFindOne: Resume.findOne,
    mrFindOne: MatchResult.findOne,
    notifFindOne: Notification.findOne,
    notifCreate: Notification.create,
    userFind: User.find,
  };
  t.after(() => {
    RecruiterProfile.findOne = orig.recruiterFindOne;
    Application.findById = orig.appFindById;
    Application.findOneAndUpdate = orig.appFindOneAndUpdate;
    Application.countDocuments = orig.appCount;
    StudentSkill.find = orig.ssFind;
    Resume.findOne = orig.resumeFindOne;
    MatchResult.findOne = orig.mrFindOne;
    Notification.findOne = orig.notifFindOne;
    Notification.create = orig.notifCreate;
    User.find = orig.userFind;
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
    if (data.user.toString() === studentUserId.toString()) {
      createdNotification = data;
    }
    return { _id: new mongoose.Types.ObjectId(), ...data };
  };
  User.find = () => ({ select: async () => [] });

  const res = createResponse();
  await updateStatus(
    {
      user: { _id: recruiterUserId },
      params: { id: application._id.toString() },
      body: {
        status: 'Interview Scheduled',
        status_note: 'Be ready 5 mins early.',
        interview_details: {
          scheduled_at: '2026-12-10T10:30:00.000Z',
          mode: 'Online',
          meeting_link: 'https://meet.example.com/abc',
          location: '',
        },
      },
    },
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, 'Interview Scheduled');
  assert.equal(res.body.interview_details.mode, 'Online');
  assert.equal(res.body.interview_details.meeting_link, 'https://meet.example.com/abc');
  assert.ok(createdNotification.message.includes('https://meet.example.com/abc'));
});

test('formatJob exposes recruiter company_details without leaking private fields', () => {
  const jobDoc = {
    _id: new mongoose.Types.ObjectId(),
    title: 'Full Stack Developer',
    companyName: 'SkillBridge Labs',
    description: 'Build web apps',
    location: 'Remote',
    jobType: 'Full-Time',
    experienceLevel: 'Entry Level',
    salaryRange: '$80k - $100k',
    isActive: true,
    requiredSkills: [{ name: 'React' }, { name: 'Node.js' }],
    recruiter: {
      _id: new mongoose.Types.ObjectId(),
      user: new mongoose.Types.ObjectId(),
      companyName: 'SkillBridge Labs Pvt Ltd',
      companyLogo: 'logo 1.png',
      companyWebsite: 'https://skillbridge.example.com',
      companyDescription: 'AI-driven career platform.',
      location: 'Bengaluru, India',
      contactEmail: 'hr@skillbridge.example.com',
      contactPhone: '+91-9999999999',
    },
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-02T00:00:00.000Z'),
  };

  const formatted = formatJob(jobDoc, 4);
  assert.deepEqual(formatted.company_details, {
    company_name: 'SkillBridge Labs Pvt Ltd',
    company_logo_url: '/media/company-logos/logo%201.png',
    company_website: 'https://skillbridge.example.com',
    company_description: 'AI-driven career platform.',
    location: 'Bengaluru, India',
    contact_email: 'hr@skillbridge.example.com',
    contact_phone: '+91-9999999999',
    verification_status: 'pending',
  });
  assert.equal(formatted.company_details.user, undefined);
  assert.equal(formatted.company_details._id, undefined);
  assert.equal(formatted.applications_count, 4);

  const fallbackJob = formatJob({
    _id: new mongoose.Types.ObjectId(),
    title: 'Backend Intern',
    companyName: 'Startup X',
    description: 'Intern role',
    location: 'Pune',
    requiredSkills: [],
    recruiter: new mongoose.Types.ObjectId(),
  });
  assert.deepEqual(fallbackJob.company_details, {
    company_name: 'Startup X',
    company_logo_url: null,
    company_website: '',
    company_description: '',
    location: '',
    contact_email: '',
    contact_phone: '',
  });
});

