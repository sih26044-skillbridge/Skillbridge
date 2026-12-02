import api from './api';

export const careerInsightsService = {
  async getOverview(range = '30d') {
    const response = await api.get('/analytics/student/overview', {
      params: { range },
    });
    return response.data;
  },

  async getApplicationHistory(params = {}) {
    const response = await api.get('/analytics/student/application-history', { params });
    return response.data;
  },

  async downloadReport() {
    const response = await api.get('/analytics/student/report', {
      responseType: 'blob',
    });
    return response.data;
  },
};
