const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { Feedback } = require('../src/models');
const { submitFeedback, listFeedback, deleteFeedback } = require('../src/controllers/feedbackController');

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

test('feedback is validated, trimmed, and saved against the current user', async (t) => {
  const originalCreate = Feedback.create;
  const userId = new mongoose.Types.ObjectId();
  let savedFeedback;
  t.after(() => {
    Feedback.create = originalCreate;
  });
  Feedback.create = async (data) => {
    savedFeedback = data;
    return data;
  };

  const response = createResponse();
  await submitFeedback(
    {
      user: { _id: userId },
      body: { rating: 5, category: 'Suggestion', message: '  A useful idea  ' },
    },
    response,
    assert.fail
  );

  assert.equal(response.statusCode, 201);
  assert.equal(savedFeedback.user, userId);
  assert.equal(savedFeedback.rating, 5);
  assert.equal(savedFeedback.category, 'Suggestion');
  assert.equal(savedFeedback.message, 'A useful idea');
});

test('feedback submission rejects an invalid rating without saving', async (t) => {
  const originalCreate = Feedback.create;
  t.after(() => {
    Feedback.create = originalCreate;
  });
  Feedback.create = assert.fail;

  const response = createResponse();
  await submitFeedback(
    { user: { _id: new mongoose.Types.ObjectId() }, body: { rating: 6, category: 'Suggestion', message: 'Idea' } },
    response,
    assert.fail
  );

  assert.equal(response.statusCode, 400);
});

test('admin feedback list is newest-first and populated with submitter identity and role', async (t) => {
  const originalFind = Feedback.find;
  const feedback = [{ message: 'Great platform' }];
  t.after(() => {
    Feedback.find = originalFind;
  });
  Feedback.find = () => ({
    sort(sortOrder) {
      assert.deepEqual(sortOrder, { createdAt: -1 });
      return this;
    },
    populate: async (path, fields) => {
      assert.equal(path, 'user');
      assert.equal(fields, 'username email role');
      return feedback;
    },
  });

  const response = createResponse();
  await listFeedback({}, response, assert.fail);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body, feedback);
});

test('admin can delete feedback and receives not found for a missing record', async (t) => {
  const originalDelete = Feedback.findByIdAndDelete;
  t.after(() => {
    Feedback.findByIdAndDelete = originalDelete;
  });

  Feedback.findByIdAndDelete = async (id) => {
    assert.equal(id, 'feedback-id');
    return { _id: id };
  };
  const deletedResponse = createResponse();
  await deleteFeedback({ params: { id: 'feedback-id' } }, deletedResponse, assert.fail);
  assert.equal(deletedResponse.statusCode, 200);

  Feedback.findByIdAndDelete = async () => null;
  const missingResponse = createResponse();
  await deleteFeedback({ params: { id: 'missing-id' } }, missingResponse, assert.fail);
  assert.equal(missingResponse.statusCode, 404);
});
