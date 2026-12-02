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
const { listFeedback, deleteFeedback } = require('../controllers/feedbackController');

router.get('/dashboard', verifyToken, requireAdmin, getDashboard);
router.get('/report', verifyToken, requireAdmin, downloadPlatformReport);

router.get('/users', verifyToken, requireAdmin, listUsers);
router.patch('/users/:id/toggle-active', verifyToken, requireAdmin, toggleUserActive);
router.patch('/users/:id/role', verifyToken, requireAdmin, updateUserRole);
router.delete('/users/:id', verifyToken, requireAdmin, deleteUser);

router.get('/jobs', verifyToken, requireAdmin, listAdminJobs);
router.patch('/jobs/:id/toggle-active', verifyToken, requireAdmin, toggleJobActive);
router.delete('/jobs/:id', verifyToken, requireAdmin, deleteAdminJob);

router.get('/applications', verifyToken, requireAdmin, listAdminApplications);

router.get('/skills', verifyToken, requireAdmin, listAdminSkills);
router.post('/skills', verifyToken, requireAdmin, createAdminSkill);
router.put('/skills/:id', verifyToken, requireAdmin, updateAdminSkill);
router.delete('/skills/:id', verifyToken, requireAdmin, deleteAdminSkill);

router.post('/announcements', verifyToken, requireAdmin, sendAnnouncement);

router.get('/feedback', verifyToken, requireAdmin, listFeedback);
router.delete('/feedback/:id', verifyToken, requireAdmin, deleteFeedback);

module.exports = router;
