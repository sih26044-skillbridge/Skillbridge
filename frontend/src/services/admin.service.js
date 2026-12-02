import api from './api';

export const adminService = {
  async getDashboard(range = '30d') {
    const response = await api.get('/admin/dashboard/', { params: { range } });
    return response.data;
  },

  async downloadReport() {
    const response = await api.get('/admin/report/', {
      responseType: 'blob',
    });
    return response.data;
  },

  async getUsers(paramsOrRole = {}) {
    const params =
      typeof paramsOrRole === 'string'
        ? paramsOrRole
          ? { role: paramsOrRole }
          : {}
        : paramsOrRole || {};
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

  async bulkUserAction(ids, action) {
    const response = await api.post('/admin/users/bulk/', { ids, action });
    return response.data;
  },

  async verifyRecruiter(id, payload) {
    const response = await api.patch(`/admin/recruiters/${id}/verify/`, payload);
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

  async closeExpiredJobs() {
    const response = await api.post('/admin/jobs/close-expired/');
    return response.data;
  },

  async dismissJobFlags(jobId) {
    const response = await api.patch(`/admin/jobs/${jobId}/dismiss-flags/`);
    return response.data;
  },

  async bulkJobAction(ids, action) {
    const response = await api.post('/admin/jobs/bulk/', { ids, action });
    return response.data;
  },

  async getApplications(params = {}) {
    const response = await api.get('/admin/applications/', { params });
    return response.data;
  },

  async getSkills(params = {}) {
    const response = await api.get('/admin/skills/', { params });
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

  async mergeSkills(sourceSkillId, targetSkillId) {
    const response = await api.post('/admin/skills/merge/', {
      source_skill_id: sourceSkillId,
      target_skill_id: targetSkillId,
    });
    return response.data;
  },

  async sendAnnouncement(payload) {
    const response = await api.post('/admin/announcements/', payload);
    return response.data;
  },

  async getFeedback(params = {}) {
    const response = await api.get('/admin/feedback/', { params });
    return response.data;
  },

  async deleteFeedback(feedbackId) {
    const response = await api.delete(`/admin/feedback/${feedbackId}/`);
    return response.data;
  },

  async bulkDeleteFeedback(ids) {
    const response = await api.post('/admin/feedback/bulk-delete/', { ids });
    return response.data;
  },

  async getAuditLogs(params = {}) {
    const response = await api.get('/admin/audit-logs/', { params });
    return response.data;
  },

  async getSettings() {
    const response = await api.get('/admin/settings/');
    return response.data;
  },

  async updateSettings(payload) {
    const response = await api.put('/admin/settings/', payload);
    return response.data;
  },
};
