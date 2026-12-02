import api from './api';

export const notificationService = {
  /**
   * Fetch notifications for the current user. Pass limit and cursor for older pages.
   */
  async getNotifications(params = {}) {
    const response = await api.get('/notifications/', { params });
    return response.data;
  },

  /**
   * Get the unread notification count (lightweight endpoint).
   */
  async getUnreadCount() {
    const response = await api.get('/notifications/unread-count/');
    return response.data;
  },

  /**
   * Mark a single notification as read.
   */
  async markAsRead(notificationId) {
    const response = await api.patch(`/notifications/${notificationId}/read/`);
    return response.data;
  },

  /**
   * Mark all notifications as read.
   */
  async markAllAsRead() {
    const response = await api.patch('/notifications/mark-all-read/');
    return response.data;
  },
};

