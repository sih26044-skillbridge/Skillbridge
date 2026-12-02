import api from './api';

const dispatchNotificationsChanged = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('skillbridge:notifications-changed'));
  }
};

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
    dispatchNotificationsChanged();
    return response.data;
  },

  /**
   * Mark all notifications as read.
   */
  async markAllAsRead() {
    const response = await api.patch('/notifications/mark-all-read/');
    dispatchNotificationsChanged();
    return response.data;
  },
};

