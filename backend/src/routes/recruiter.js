const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { requireRecruiter } = require('../middleware/roles');
const {
  getProfile,
  updateProfile,
  uploadCompanyLogo,
  getRecruiterJobs,
} = require('../controllers/recruiterController');
const { submitFeedback } = require('../controllers/feedbackController');
const companyLogoUpload = require('../middleware/companyLogoUpload');

router.get('/profile', verifyToken, requireRecruiter, getProfile);
router.put('/profile', verifyToken, requireRecruiter, updateProfile);
router.post('/company-logo', verifyToken, requireRecruiter, companyLogoUpload.single('file'), uploadCompanyLogo);
router.get('/jobs', verifyToken, requireRecruiter, getRecruiterJobs);
router.post('/feedback', verifyToken, requireRecruiter, submitFeedback);

module.exports = router;
