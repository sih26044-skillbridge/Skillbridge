/**
 * Notification Controller — CRUD for student notifications (Mongoose)
 */

const { Notification } = require('../models');

// GET /api/notifications — get all notifications for the authenticated user
const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);

    const formatted = notifications.map((n) => ({
      id: n._id.toString(),
      type: n.type,
      title: n.title,
      message: n.message,
      icon: n.icon,
      is_read: n.isRead,
      link_url: n.linkUrl,
      created_at: n.createdAt,
    }));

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
    console.error('[Notification] Failed to create notification:', err.message);
    return null;
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  createNotification,
};

