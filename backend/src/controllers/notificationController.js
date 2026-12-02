/**
 * Notification Controller — CRUD for student notifications (Mongoose)
 */

const mongoose = require('mongoose');
const { Notification, User } = require('../models');

const formatNotification = (notification) => ({
  id: notification._id.toString(),
  type: notification.type,
  title: notification.title,
  message: notification.message,
  icon: notification.icon,
  is_read: notification.isRead,
  link_url: notification.linkUrl,
  created_at: notification.createdAt,
});

// GET /api/notifications — get all notifications for the authenticated user
const getNotifications = async (req, res, next) => {
  try {
    const allowedQueryKeys = new Set(['limit', 'cursor']);
    if (Object.keys(req.query).some((key) => !allowedQueryKeys.has(key))) {
      return res.status(400).json({ detail: 'Unsupported notification query parameter.' });
    }

    let limit = 50;
    if (req.query.limit !== undefined) {
      if (
        typeof req.query.limit !== 'string' ||
        !/^\d+$/.test(req.query.limit) ||
        Number(req.query.limit) < 1 ||
        Number(req.query.limit) > 100
      ) {
        return res.status(400).json({ detail: 'limit must be an integer between 1 and 100.' });
      }
      limit = Number(req.query.limit);
    }

    const filter = { user: req.user._id };
    if (req.query.cursor !== undefined) {
      if (
        typeof req.query.cursor !== 'string' ||
        !/^[a-f\d]{24}$/i.test(req.query.cursor)
      ) {
        return res.status(400).json({ detail: 'cursor must be a notification ID.' });
      }

      const cursor = await Notification.findOne({
        _id: new mongoose.Types.ObjectId(req.query.cursor),
        user: req.user._id,
      }).select('_id createdAt');
      if (!cursor) {
        return res.status(400).json({ detail: 'cursor is invalid for this account.' });
      }

      filter.$or = [
        { createdAt: { $lt: cursor.createdAt } },
        { createdAt: cursor.createdAt, _id: { $lt: cursor._id } },
      ];
    }

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1);
    const hasMore = notifications.length > limit;
    const page = notifications.slice(0, limit);
    const formatted = page.map(formatNotification);

    if (Object.keys(req.query).length > 0) {
      return res.status(200).json({
        notifications: formatted,
        next_cursor: hasMore ? page[page.length - 1]._id.toString() : null,
        has_more: hasMore,
      });
    }

    return res.status(200).json(formatted);
  } catch (err) {
    next(err);
  }
};

// GET /api/notifications/unread-count — just the unread count (lightweight)
const getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({
      user: req.user._id,
      isRead: false,
    });
    return res.status(200).json({ unread_count: count });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/notifications/:id/read — mark a single notification as read
const markAsRead = async (req, res, next) => {
  try {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notif) {
      return res.status(404).json({ detail: 'Notification not found.' });
    }
    return res.status(200).json({
      id: notif._id.toString(),
      is_read: notif.isRead,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/notifications/mark-all-read — mark all notifications as read
const markAllAsRead = async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      { user: req.user._id, isRead: false },
      { isRead: true }
    );
    return res.status(200).json({
      updated_count: result.modifiedCount,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Helper: create a notification with duplicate prevention.
 * Not an HTTP handler — called internally from other controllers.
 *
 * @param {Object} opts
 * @param {string} opts.userId      - Mongo ObjectId of the user
 * @param {string} opts.type        - notification type
 * @param {string} opts.title       - display title
 * @param {string} opts.message     - display message
 * @param {string} opts.icon        - icon key
 * @param {string} opts.linkUrl     - click-through URL
 * @param {string} opts.eventKey    - unique event key for dedup
 */
const createNotification = async ({ userId, type, title, message, icon, linkUrl, eventKey }) => {
  try {
    // If an eventKey is provided, check for duplicates before inserting
    if (eventKey) {
      const existing = await Notification.findOne({ user: userId, eventKey });
      if (existing) {
        return existing; // duplicate — do nothing
      }
    }

    const notif = await Notification.create({
      user: userId,
      type,
      title,
      message,
      icon: icon || 'bell',
      linkUrl: linkUrl || '',
      eventKey: eventKey || '',
    });
    return notif;
  } catch (err) {
    // If duplicate key error (race condition), swallow it — it's by design
    if (err.code === 11000) {
      return null;
    }
    throw err;
  }
};

/**
 * Persist a platform activity notification for each active administrator.
 * Messages passed to this helper should not include personal or account-sensitive data.
 */
const notifyAdmins = async ({ type, title, message, icon, linkUrl, eventKey }) => {
  try {
    const admins = await User.find({
      isActive: true,
      $or: [{ role: 'admin' }, { isStaff: true }],
    }).select('_id');

    const results = await Promise.allSettled(
      admins.map((admin) =>
        createNotification({
          userId: admin._id,
          type,
          title,
          message,
          icon,
          linkUrl: linkUrl || '/admin/dashboard',
          eventKey: `admin:${eventKey}`,
        })
      )
    );

    results.forEach((result) => {
      if (result.status === 'rejected') {
        console.error(`[Notifications] Failed to notify an admin about ${eventKey}:`, result.reason);
      }
    });
  } catch (err) {
    console.error(`[Notifications] Failed to find admins for ${eventKey}:`, err);
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  createNotification,
  notifyAdmins,
};

