const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const {
  AuditLog,
  Feedback,
  Job,
  Notification,
  PlatformSettings,
  RecruiterProfile,
  Skill,
  StudentSkill,
  User,
} = require('../src/models');
const { createJob, reportJob } = require('../src/controllers/jobController');
const {
  verifyRecruiter,
  bulkUserAction,
  closeExpiredJobs,
  dismissJobFlags,
  mergeAdminSkills,
  bulkDeleteFeedback,
  listAuditLogs,
  updateAdminSettings,
} = require('../src/controllers/adminOpsController');

const createResponse = () => ({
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
});

test('verifyRecruiter updates verification status, notifies recruiter, and logs audit entry', async (t) => {
  const adminId = new mongoose.Types.ObjectId();
  const recruiterUserId = new mongoose.Types.ObjectId();
  const profileId = new mongoose.Types.ObjectId();
  const profile = {
    _id: profileId,
    user: recruiterUserId,
    companyName: 'Verified Tech',
    verificationStatus: 'pending',
    verificationNote: '',
    verifiedAt: null,
    verifiedBy: null,
    async save() {},
  };

  let createdNotif = null;
  let createdAudit = null;
  const orig = {
    rpFindById: RecruiterProfile.findById,
    notifCreate: Notification.create,
    auditCreate: AuditLog.create,
  };
  t.after(() => {
    RecruiterProfile.findById = orig.rpFindById;
    Notification.create = orig.notifCreate;
    AuditLog.create = orig.auditCreate;
  });

  RecruiterProfile.findById = async () => profile;
  Notification.create = async (doc) => {
    createdNotif = doc;
    return doc;
  };
  AuditLog.create = async (doc) => {
    createdAudit = doc;
    return doc;
  };

  const res = createResponse();
  await verifyRecruiter(
    {
      user: { _id: adminId, username: 'superadmin' },
      params: { id: profileId.toString() },
      body: { status: 'verified', note: 'Approved via domain check' },
    },
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.verification_status, 'verified');
  assert.equal(profile.verificationStatus, 'verified');
  assert.equal(createdNotif.user.toString(), recruiterUserId.toString());
  assert.equal(createdAudit.action, 'recruiter_verify');
});

test('createJob blocks unverified recruiters when requireRecruiterApproval setting is enabled', async (t) => {
  const orig = {
    rpFindOne: RecruiterProfile.findOne,
    psFindOne: PlatformSettings.findOne,
  };
  t.after(() => {
    RecruiterProfile.findOne = orig.rpFindOne;
    PlatformSettings.findOne = orig.psFindOne;
  });

  RecruiterProfile.findOne = async () => ({
    _id: new mongoose.Types.ObjectId(),
    companyName: 'Unverified Co',
    verificationStatus: 'pending',
  });
  PlatformSettings.findOne = async () => ({
    key: 'global',
    requireRecruiterApproval: true,
    maxActiveJobsPerRecruiter: 25,
    allowStudentRegistration: true,
    allowRecruiterRegistration: true,
  });

  const res = createResponse();
  await createJob(
    {
      user: { _id: new mongoose.Types.ObjectId(), username: 'rec1' },
      body: { title: 'SWE', description: 'Build', location: 'Remote' },
    },
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 403);
  assert.match(res.body.detail, /verified/i);
});

test('reportJob flags a job once per reporter and dismissJobFlags clears reports', async (t) => {
  const userId = new mongoose.Types.ObjectId();
  const job = {
    _id: new mongoose.Types.ObjectId(),
    title: 'Suspicious Role',
    companyName: 'Unknown',
    isFlagged: false,
    flagCount: 0,
    flaggedAt: null,
    reports: [],
    async save() {},
  };

  const orig = {
    jobFindById: Job.findById,
    userFind: User.find,
    auditCreate: AuditLog.create,
  };
  t.after(() => {
    Job.findById = orig.jobFindById;
    User.find = orig.userFind;
    AuditLog.create = orig.auditCreate;
  });

  Job.findById = async () => job;
  User.find = () => ({ select: async () => [] });
  AuditLog.create = async (d) => d;

  const firstRes = createResponse();
  await reportJob(
    { user: { _id: userId }, params: { id: job._id.toString() }, body: { reason: 'Spam / Scam' } },
    firstRes,
    assert.fail
  );
  assert.equal(firstRes.statusCode, 201);
  assert.equal(job.isFlagged, true);
  assert.equal(job.flagCount, 1);

  const dupRes = createResponse();
  await reportJob(
    { user: { _id: userId }, params: { id: job._id.toString() }, body: { reason: 'Spam / Scam' } },
    dupRes,
    assert.fail
  );
  assert.equal(dupRes.statusCode, 400);

  const clearRes = createResponse();
  await dismissJobFlags(
    { user: { _id: new mongoose.Types.ObjectId(), username: 'admin' }, params: { id: job._id.toString() } },
    clearRes,
    assert.fail
  );
  assert.equal(clearRes.statusCode, 200);
  assert.equal(job.isFlagged, false);
  assert.equal(job.flagCount, 0);
});

test('closeExpiredJobs closes expired active jobs and records audit entry', async (t) => {
  let capturedFilter = null;
  const orig = {
    jobUpdateMany: Job.updateMany,
    auditCreate: AuditLog.create,
  };
  t.after(() => {
    Job.updateMany = orig.jobUpdateMany;
    AuditLog.create = orig.auditCreate;
  });

  Job.updateMany = async (filter) => {
    capturedFilter = filter;
    return { modifiedCount: 3 };
  };
  AuditLog.create = async (d) => d;

  const res = createResponse();
  await closeExpiredJobs({ user: { _id: new mongoose.Types.ObjectId(), username: 'admin' } }, res, assert.fail);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.modified_count, 3);
  assert.equal(capturedFilter.isActive, true);
  assert.ok(capturedFilter.applicationDeadline.$lt instanceof Date);
});

test('mergeAdminSkills deduplicates student links and job skills cleanly', async (t) => {
  const sourceId = new mongoose.Types.ObjectId();
  const targetId = new mongoose.Types.ObjectId();
  const studentA = new mongoose.Types.ObjectId();
  const studentB = new mongoose.Types.ObjectId();

  const linkB = { _id: new mongoose.Types.ObjectId(), studentProfile: studentB, skill: sourceId, saved: false, async save() { this.saved = true; } };
  const linkA = { _id: new mongoose.Types.ObjectId(), studentProfile: studentA, skill: sourceId };
  const jobDoc = { requiredSkills: [sourceId, targetId], saved: false, async save() { this.saved = true; } };

  let deletedLinkId = null;
  let deletedSkillId = null;

  const orig = {
    skillFindById: Skill.findById,
    skillDeleteOne: Skill.deleteOne,
    ssFind: StudentSkill.find,
    ssFindOne: StudentSkill.findOne,
    ssDeleteOne: StudentSkill.deleteOne,
    jobFind: Job.find,
    auditCreate: AuditLog.create,
  };
  t.after(() => {
    Skill.findById = orig.skillFindById;
    Skill.deleteOne = orig.skillDeleteOne;
    StudentSkill.find = orig.ssFind;
    StudentSkill.findOne = orig.ssFindOne;
    StudentSkill.deleteOne = orig.ssDeleteOne;
    Job.find = orig.jobFind;
    AuditLog.create = orig.auditCreate;
  });

  Skill.findById = async (id) =>
    id.toString() === sourceId.toString()
      ? { _id: sourceId, name: 'ReactJS' }
      : { _id: targetId, name: 'React' };
  StudentSkill.find = async () => [linkA, linkB];
  StudentSkill.findOne = async ({ studentProfile }) =>
    studentProfile.toString() === studentA.toString() ? { _id: new mongoose.Types.ObjectId() } : null;
  StudentSkill.deleteOne = async ({ _id }) => {
    deletedLinkId = _id;
  };
  Job.find = async () => [jobDoc];
  Skill.deleteOne = async ({ _id }) => {
    deletedSkillId = _id;
  };
  AuditLog.create = async (d) => d;

  const res = createResponse();
  await mergeAdminSkills(
    {
      user: { _id: new mongoose.Types.ObjectId(), username: 'admin' },
      body: { source_skill_id: sourceId.toString(), target_skill_id: targetId.toString() },
    },
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 200);
  assert.equal(deletedLinkId.toString(), linkA._id.toString());
  assert.equal(linkB.skill.toString(), targetId.toString());
  assert.equal(linkB.saved, true);
  assert.equal(jobDoc.requiredSkills.length, 1);
  assert.equal(jobDoc.requiredSkills[0].toString(), targetId.toString());
  assert.equal(deletedSkillId.toString(), sourceId.toString());
});

test('bulkUserAction excludes current admin and bulkDeleteFeedback deletes selected items', async (t) => {
  const adminId = new mongoose.Types.ObjectId();
  const otherId = new mongoose.Types.ObjectId();
  let updatedIds = null;

  const orig = {
    userUpdateMany: User.updateMany,
    fbDeleteMany: Feedback.deleteMany,
    auditCreate: AuditLog.create,
  };
  t.after(() => {
    User.updateMany = orig.userUpdateMany;
    Feedback.deleteMany = orig.fbDeleteMany;
    AuditLog.create = orig.auditCreate;
  });

  User.updateMany = async (filter) => {
    updatedIds = filter._id.$in;
    return { modifiedCount: 1 };
  };
  Feedback.deleteMany = async () => ({ deletedCount: 2 });
  AuditLog.create = async (d) => d;

  const userRes = createResponse();
  await bulkUserAction(
    { user: { _id: adminId, username: 'admin' }, body: { ids: [adminId.toString(), otherId.toString()], action: 'suspend' } },
    userRes,
    assert.fail
  );
  assert.equal(userRes.statusCode, 200);
  assert.deepEqual(updatedIds, [otherId.toString()]);
  assert.equal(userRes.body.skipped_self, true);

  const fbRes = createResponse();
  await bulkDeleteFeedback(
    { user: { _id: adminId, username: 'admin' }, body: { ids: ['f1', 'f2'] } },
    fbRes,
    assert.fail
  );
  assert.equal(fbRes.statusCode, 200);
  assert.equal(fbRes.body.deleted_count, 2);
});

test('listAuditLogs paginates and updateAdminSettings validates & persists configuration', async (t) => {
  const orig = {
    auditCount: AuditLog.countDocuments,
    auditFind: AuditLog.find,
    auditCreate: AuditLog.create,
    psFindOneAndUpdate: PlatformSettings.findOneAndUpdate,
  };
  t.after(() => {
    AuditLog.countDocuments = orig.auditCount;
    AuditLog.find = orig.auditFind;
    AuditLog.create = orig.auditCreate;
    PlatformSettings.findOneAndUpdate = orig.psFindOneAndUpdate;
  });

  AuditLog.countDocuments = async () => 1;
  AuditLog.find = () => ({
    sort() { return this; },
    skip() { return this; },
    limit: async () => [
      {
        _id: new mongoose.Types.ObjectId(),
        adminUsername: 'admin',
        action: 'settings_update',
        targetType: 'settings',
        targetLabel: 'Platform',
        details: 'Updated',
        createdAt: new Date(),
      },
    ],
  });
  AuditLog.create = async (d) => d;
  PlatformSettings.findOneAndUpdate = async (_q, update) => ({
    ...update.$set,
    updatedAt: new Date(),
  });

  const logsRes = createResponse();
  await listAuditLogs({ query: { page: '1', limit: '20' } }, logsRes, assert.fail);
  assert.equal(logsRes.statusCode, 200);
  assert.equal(logsRes.body.items.length, 1);
  assert.equal(logsRes.body.pagination.total, 1);

  const badSettingsRes = createResponse();
  await updateAdminSettings(
    { user: { _id: new mongoose.Types.ObjectId(), username: 'admin' }, body: { max_active_jobs_per_recruiter: -5 } },
    badSettingsRes,
    assert.fail
  );
  assert.equal(badSettingsRes.statusCode, 400);

  const okSettingsRes = createResponse();
  await updateAdminSettings(
    {
      user: { _id: new mongoose.Types.ObjectId(), username: 'admin' },
      body: {
        require_recruiter_approval: true,
        max_active_jobs_per_recruiter: 10,
        allow_student_registration: true,
        allow_recruiter_registration: false,
        maintenance_banner: 'Maintenance tonight 11 PM',
      },
    },
    okSettingsRes,
    assert.fail
  );
  assert.equal(okSettingsRes.statusCode, 200);
  assert.equal(okSettingsRes.body.require_recruiter_approval, true);
  assert.equal(okSettingsRes.body.allow_recruiter_registration, false);
  assert.equal(okSettingsRes.body.maintenance_banner, 'Maintenance tonight 11 PM');
});
