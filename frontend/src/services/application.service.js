import api from './api';

export const applicationService = {
  async applyJob(jobId, coverLetter = '') {
    const response = await api.post('/applications/', {
      job_id: jobId,
      cover_letter: coverLetter,
    });
    return response.data;
  },

  async getMyApplications() {
    const response = await api.get('/applications/my/');
    return response.data;
  },

  async updateStatus(applicationId, newStatus, statusNote = '', interviewDetails = null) {
    const payload = {
      status: newStatus,
      status_note: statusNote,
    };
    if (interviewDetails) {
      payload.interview_details = interviewDetails;
    }
    const response = await api.patch(`/applications/${applicationId}/status/`, payload);
    return response.data;
  },

  async withdrawApplication(applicationId, reason, details = '') {
    const response = await api.patch(`/applications/${applicationId}/withdraw/`, {
      withdrawal_reason: reason,
      withdrawal_details: details,
    });
    return response.data;
  },
};
