const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { RecruiterProfile } = require('../src/models');
const { uploadCompanyLogo } = require('../src/controllers/recruiterController');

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

test('recruiter company logo upload saves the file and returns its media URL', async (t) => {
  const originalFindOne = RecruiterProfile.findOne;
  const userId = new mongoose.Types.ObjectId();
  let saved = false;
  const profile = {
    companyLogo: '',
    async save() {
      saved = true;
    },
  };
  t.after(() => {
    RecruiterProfile.findOne = originalFindOne;
  });
  RecruiterProfile.findOne = async (filter) => {
    assert.deepEqual(filter, { user: userId });
    return profile;
  };

  const response = createResponse();
  await uploadCompanyLogo(
    {
      user: { _id: userId },
      file: { filename: 'company-logo-example.png' },
    },
    response,
    assert.fail
  );

  assert.equal(response.statusCode, 200);
  assert.equal(saved, true);
  assert.equal(profile.companyLogo, 'company-logo-example.png');
  assert.equal(response.body.company_logo_url, '/media/company-logos/company-logo-example.png');
});

test('recruiter company logo upload rejects a missing file', async () => {
  const response = createResponse();
  await uploadCompanyLogo({ user: {} }, response, assert.fail);

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.detail, 'Choose a company logo to upload.');
});
