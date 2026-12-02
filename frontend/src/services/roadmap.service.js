
import api from './api';

export const roadmapService = {
  async getRoadmaps() {
    const response = await api.get('/roadmaps/');
    return response.data;
  },

  async createRoadmap(jobId) {
    const response = await api.post('/roadmaps/', {
      job_id: jobId,
    });
    return response.data;
  },

  async updateMilestone(roadmapId, milestoneId, status) {
    const response = await api.patch(
      `/roadmaps/${roadmapId}/milestones/${milestoneId}`,
      { status }
    );
    return response.data;
  },
};
