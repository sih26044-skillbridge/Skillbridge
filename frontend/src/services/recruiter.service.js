import api from './api';

export const recruiterService = {
  async getProfile() {
    const response = await api.get('/recruiter/profile/');
    return response.data;
  },

  async updateProfile(profileData) {
    const response = await api.put('/recruiter/profile/', profileData);
    return response.data;
  },

  async uploadCompanyLogo(file) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/recruiter/company-logo/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  async getAllApplicants() {
    const response = await api.get('/recruiter/applications/');
    return response.data;
  },

  async getAnalytics() {
    const response = await api.get('/recruiter/analytics/');
    return response.data;
  },

  async submitFeedback(feedback) {
    const response = await api.post('/recruiter/feedback/', feedback);
    return response.data;
  },
};
