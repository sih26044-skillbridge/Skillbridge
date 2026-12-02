const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { requireStudent } = require('../middleware/roles');
const {
  saveJob,
  getSavedJobs,
  removeSavedJob,
  checkSavedJob,
  getSavedJobStats,
} = require('../controllers/savedJobController');

router.use(verifyToken, requireStudent);
router.get('/stats', getSavedJobStats);
router.get('/check/:jobId', checkSavedJob);
router.get('/', getSavedJobs);
router.post('/', saveJob);
router.delete('/:jobId', removeSavedJob);

module.exports = router;
