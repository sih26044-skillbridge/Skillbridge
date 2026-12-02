const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { requireStudent } = require('../middleware/roles');
const {
  getStudentOverview,
  getStudentApplicationHistory,
  downloadStudentReport,
} = require('../controllers/analyticsController');

router.use(verifyToken, requireStudent);

router.get('/student/overview', getStudentOverview);
router.get('/student/application-history', getStudentApplicationHistory);
router.get('/student/report', downloadStudentReport);

module.exports = router;
