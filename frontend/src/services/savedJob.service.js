import api from './api';

export const savedJobService = {
  async saveJob(jobId) {
    const response = await api.post('/saved-jobs/', { job_id: jobId });
    return response.data;
  },

  async getSavedJobs(params = {}) {
    const response = await api.get('/saved-jobs/', { params });
    return response.data;
  },

  async removeJob(jobId) {
    const response = await api.delete(`/saved-jobs/${jobId}/`);
    return response.data;
  },

  async checkJob(jobId) {
    const response = await api.get(`/saved-jobs/check/${jobId}/`);
    return response.data;
  },

  async getStats() {
    const response = await api.get('/saved-jobs/stats/');
    return response.data;
  },
};
