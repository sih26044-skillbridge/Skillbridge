const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { Notification, User } = require('../src/models');
const {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  notifyAdmins,
} = require('../src/controllers/notificationController');

test('platform events generate deduplicated, privacy-conscious notifications for active admins', async (t) => {
  const activeAdminId = new mongoose.Types.ObjectId();
  const staffId = new mongoose.Types.ObjectId();
  const notifications = [];
  let userFilter;
  const originalUserFind = User.find;
  const originalNotificationFindOne = Notification.findOne;
  const originalNotificationCreate = Notification.create;

  t.after(() => {
    User.find = originalUserFind;
    Notification.findOne = originalNotificationFindOne;
    Notification.create = originalNotificationCreate;
  });

  User.find = (filter) => {
    userFilter = filter;
    return {
      select: async () => [{ _id: activeAdminId }, { _id: staffId }],
    };
  };
  Notification.findOne = async () => null;
  Notification.create = async (data) => {
    notifications.push(data);
    return { _id: new mongoose.Types.ObjectId(), ...data };
  };

  const eventTypes = [
    'admin_student_registered',
    'admin_recruiter_registered',
    'admin_job_posted',
    'admin_application_activity',
  ];

  for (const [index, type] of eventTypes.entries()) {
    await notifyAdmins({
      type,
      title: `Activity ${index}`,
      message: 'A new platform activity occurred.',
      eventKey: `platform-event-${index}`,
    });
  }

  assert.deepEqual(userFilter.$or, [{ role: 'admin' }, { isStaff: true }]);
  assert.equal(userFilter.isActive, true);
  assert.equal(notifications.length, eventTypes.length * 2);
  assert.deepEqual(
    [...new Set(notifications.map((notification) => notification.type))].sort(),
    [...eventTypes].sort()
  );
  assert.ok(notifications.every((notification) => notification.linkUrl === '/admin/dashboard'));
  assert.ok(notifications.every((notification) => !notification.message.includes('@')));
  assert.ok(Notification.schema.path('type').enumValues.includes('admin_student_registered'));
});

test('admin notification history supports owner-scoped cursor pagination', async (t) => {
  const adminId = new mongoose.Types.ObjectId();
  const cursorId = new mongoose.Types.ObjectId();
  const notificationId = new mongoose.Types.ObjectId();
  const cursor = { _id: cursorId, createdAt: new Date('2026-01-01T00:00:00Z') };
  const row = {
    _id: notificationId,
    user: adminId,
    type: 'admin_job_posted',
    title: 'New Job Posted',
    message: 'A new job posting was created.',
    icon: 'briefcase',
    isRead: false,
    linkUrl: '/admin/dashboard',
    createdAt: new Date('2025-12-31T23:59:00Z'),
  };
  const originalFindOne = Notification.findOne;
  const originalFind = Notification.find;
  t.after(() => {
    Notification.findOne = originalFindOne;
    Notification.find = originalFind;
  });

  Notification.findOne = (filter) => {
    assert.equal(String(filter.user), String(adminId));
    assert.equal(String(filter._id), String(cursorId));
    return { select: async () => cursor };
  };
  Notification.find = (filter) => {
    assert.equal(String(filter.user), String(adminId));
    assert.ok(filter.$or);
    return {
      sort(sortOrder) {
        assert.deepEqual(sortOrder, { createdAt: -1, _id: -1 });
        return this;
      },
      limit: async (count) => {
        assert.equal(count, 2);
        return [row];
      },
    };
  };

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
  await getNotifications(
    {
      user: { _id: adminId },
      query: { limit: '1', cursor: String(cursorId) },
    },
    response,
    (error) => {
      throw error;
    }
  );

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.notifications[0].id, String(notificationId));
  assert.equal(response.body.next_cursor, null);
  assert.equal(response.body.has_more, false);
});

test('student and recruiter notification reads cannot select another recipient', async (t) => {
  const originalFind = Notification.find;
  t.after(() => {
    Notification.find = originalFind;
  });

  const recipientIds = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
  let queries = 0;
  Notification.find = (filter) => {
    queries += 1;
    assert.ok(recipientIds.some((id) => String(filter.user) === String(id)));
    assert.deepEqual(Object.keys(filter), ['user']);
    return {
      sort() {
        return this;
      },
      limit: async () => [],
    };
  };

  for (const [index, role] of ['student', 'recruiter'].entries()) {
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
    await getNotifications(
      { user: { _id: recipientIds[index], role }, query: {} },
      response,
      (error) => {
        throw error;
      }
    );
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body, []);
  }

  const invalidQueryResponse = {
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  await getNotifications(
    {
      user: { _id: recipientIds[0], role: 'student' },
      query: { user_id: String(recipientIds[1]) },
    },
    invalidQueryResponse,
    (error) => {
      throw error;
    }
  );
  assert.equal(invalidQueryResponse.statusCode, 400);
  assert.equal(queries, 2);
});

test('marking notifications as read scopes the update to the authenticated recipient', async (t) => {
  const authenticatedUserId = new mongoose.Types.ObjectId();
  const notificationId = new mongoose.Types.ObjectId();
  const otherUserId = new mongoose.Types.ObjectId();
  const originalFindOneAndUpdate = Notification.findOneAndUpdate;
  t.after(() => {
    Notification.findOneAndUpdate = originalFindOneAndUpdate;
  });

  Notification.findOneAndUpdate = async (filter) => {
    assert.equal(String(filter.user), String(authenticatedUserId));
    assert.notEqual(String(filter.user), String(otherUserId));
    return null;
  };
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

  await markAsRead(
    {
      params: { id: String(notificationId) },
      user: { _id: authenticatedUserId, role: 'recruiter' },
    },
    response,
    (error) => {
      throw error;
    }
  );

  assert.equal(response.statusCode, 404);
  assert.equal(response.body.detail, 'Notification not found.');
});

test('unread counts and mark-all updates are scoped to the signed-in user', async (t) => {
  const studentUserId = new mongoose.Types.ObjectId();
  const otherUserId = new mongoose.Types.ObjectId();
  const originalCountDocuments = Notification.countDocuments;
  const originalUpdateMany = Notification.updateMany;
  t.after(() => {
    Notification.countDocuments = originalCountDocuments;
    Notification.updateMany = originalUpdateMany;
  });

  Notification.countDocuments = async (filter) => {
    assert.equal(String(filter.user), String(studentUserId));
    assert.notEqual(String(filter.user), String(otherUserId));
    assert.equal(filter.isRead, false);
    return 3;
  };
  Notification.updateMany = async (filter, update) => {
    assert.equal(String(filter.user), String(studentUserId));
    assert.notEqual(String(filter.user), String(otherUserId));
    assert.equal(filter.isRead, false);
    assert.deepEqual(update, { isRead: true });
    return { modifiedCount: 3 };
  };

  const createResponse = () => ({
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  });

  const countResponse = createResponse();
  await getUnreadCount({ user: { _id: studentUserId }, query: {} }, countResponse, (error) => {
    throw error;
  });
  assert.equal(countResponse.body.unread_count, 3);

  const markAllResponse = createResponse();
  await markAllAsRead({ user: { _id: studentUserId } }, markAllResponse, (error) => {
    throw error;
  });
  assert.equal(markAllResponse.body.updated_count, 3);
});
