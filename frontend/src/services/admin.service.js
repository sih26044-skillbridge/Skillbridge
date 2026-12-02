import api from './api';

export const adminService = {
  async getDashboard() {
    const response = await api.get('/admin/dashboard/');
    return response.data;
  },

  async downloadReport() {
    const response = await api.get('/admin/report/', {
      responseType: 'blob',
    });
    return response.data;
  },

  async getUsers(role = '') {
    const params = role ? { role } : {};
    const response = await api.get('/admin/users/', { params });
    return response.data;
  },

  async toggleUserActive(userId) {
    const response = await api.patch(`/admin/users/${userId}/toggle-active/`);
    return response.data;
  },

  async updateUserRole(userId, role) {
    const response = await api.patch(`/admin/users/${userId}/role/`, { role });
    return response.data;
  },

  async deleteUser(userId) {
    const response = await api.delete(`/admin/users/${userId}/`);
    return response.data;
  },

  async getAllJobs(params = {}) {
    const response = await api.get('/admin/jobs/', { params });
    return response.data;
  },

  async toggleJobActive(jobId) {
    const response = await api.patch(`/admin/jobs/${jobId}/toggle-active/`);
    return response.data;
  },

  async deleteJob(jobId) {
    const response = await api.delete(`/admin/jobs/${jobId}/`);
    return response.data;
  },

  async getApplications(params = {}) {
    const response = await api.get('/admin/applications/', { params });
    return response.data;
  },

  async getSkills() {
    const response = await api.get('/admin/skills/');
    return response.data;
  },

  async createSkill(skillData) {
    const response = await api.post('/admin/skills/', skillData);
    return response.data;
  },

  async updateSkill(skillId, skillData) {
    const response = await api.put(`/admin/skills/${skillId}/`, skillData);
    return response.data;
  },

  async deleteSkill(skillId) {
    const response = await api.delete(`/admin/skills/${skillId}/`);
    return response.data;
  },

  async sendAnnouncement(payload) {
    const response = await api.post('/admin/announcements/', payload);
    return response.data;
  },

  async getFeedback() {
    const response = await api.get('/admin/feedback/');
    return response.data;
  },

  async deleteFeedback(feedbackId) {
    const response = await api.delete(`/admin/feedback/${feedbackId}/`);
    return response.data;
  },
};
