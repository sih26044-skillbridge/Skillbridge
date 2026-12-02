import api from './api';

export const recruiterService = {
  async submitFeedback(feedback) {
    const response = await api.post('/recruiter/feedback/', feedback);
    return response.data;
  },
};
