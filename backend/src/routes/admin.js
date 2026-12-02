const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/roles');
const {
  getDashboard,
  listUsers,
  toggleJobActive,
  toggleUserActive,
  updateUserRole,
  deleteUser,
  listAdminJobs,
  deleteAdminJob,
  listAdminApplications,
  listAdminSkills,
  createAdminSkill,
  updateAdminSkill,
  deleteAdminSkill,
  sendAnnouncement,
  downloadPlatformReport,
} = require('../controllers/adminController');
const {
  verifyRecruiter,
  bulkUserAction,
  closeExpiredJobs,
  dismissJobFlags,
  bulkJobAction,
  mergeAdminSkills,
  bulkDeleteFeedback,
  listAuditLogs,
  getAdminSettings,
  updateAdminSettings,
} = require('../controllers/adminOpsController');
const { listFeedback, deleteFeedback } = require('../controllers/feedbackController');

router.get('/dashboard', verifyToken, requireAdmin, getDashboard);
router.get('/report', verifyToken, requireAdmin, downloadPlatformReport);

router.get('/users', verifyToken, requireAdmin, listUsers);
router.post('/users/bulk', verifyToken, requireAdmin, bulkUserAction);
router.patch('/users/:id/toggle-active', verifyToken, requireAdmin, toggleUserActive);
router.patch('/users/:id/role', verifyToken, requireAdmin, updateUserRole);
router.delete('/users/:id', verifyToken, requireAdmin, deleteUser);

router.patch('/recruiters/:id/verify', verifyToken, requireAdmin, verifyRecruiter);

router.get('/jobs', verifyToken, requireAdmin, listAdminJobs);
router.post('/jobs/close-expired', verifyToken, requireAdmin, closeExpiredJobs);
router.post('/jobs/bulk', verifyToken, requireAdmin, bulkJobAction);
router.patch('/jobs/:id/toggle-active', verifyToken, requireAdmin, toggleJobActive);
router.patch('/jobs/:id/dismiss-flags', verifyToken, requireAdmin, dismissJobFlags);
router.delete('/jobs/:id', verifyToken, requireAdmin, deleteAdminJob);

router.get('/applications', verifyToken, requireAdmin, listAdminApplications);

router.get('/skills', verifyToken, requireAdmin, listAdminSkills);
router.post('/skills', verifyToken, requireAdmin, createAdminSkill);
router.post('/skills/merge', verifyToken, requireAdmin, mergeAdminSkills);
router.put('/skills/:id', verifyToken, requireAdmin, updateAdminSkill);
router.delete('/skills/:id', verifyToken, requireAdmin, deleteAdminSkill);

router.post('/announcements', verifyToken, requireAdmin, sendAnnouncement);

router.get('/feedback', verifyToken, requireAdmin, listFeedback);
router.post('/feedback/bulk-delete', verifyToken, requireAdmin, bulkDeleteFeedback);
router.delete('/feedback/:id', verifyToken, requireAdmin, deleteFeedback);

router.get('/audit-logs', verifyToken, requireAdmin, listAuditLogs);

router.get('/settings', verifyToken, requireAdmin, getAdminSettings);
router.put('/settings', verifyToken, requireAdmin, updateAdminSettings);

module.exports = router;
