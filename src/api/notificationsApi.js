// src/api/notificationsApi.js
import apiClient from './client';

export const notificationsApi = {
  /**
   * Get user notifications
   * @returns {Promise} { notifications, unreadCount }
   */
  getNotifications: () => {
    // ✅ No token check needed - cookie is sent automatically
    return apiClient.get('/notifications');
  },

  /**
   * Get notification preferences
   * @returns {Promise} preferences object or null
   */
  getPreferences: () => apiClient.get('/notifications/preferences'),

  /**
   * Update notification preferences
   * @param {object} preferences
   * @returns {Promise}
   */
  updatePreferences: (preferences) =>
    apiClient.put('/notifications/preferences', { preferences }),

  /**
   * Mark notification as read
   * @param {string} id - Notification ID
   * @returns {Promise}
   */
  markAsRead: (id) => apiClient.patch(`/notifications/${id}/read`),

  /**
   * Mark all notifications as read
   * @returns {Promise}
   */
  markAllAsRead: () => apiClient.patch('/notifications/read-all'),

  /**
   * Delete notification
   * @param {string} id - Notification ID
   * @returns {Promise}
   */
  deleteNotification: (id) => apiClient.delete(`/notifications/${id}`),
};

export default notificationsApi;