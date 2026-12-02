const express = require('express');
const router = express.Router();
const {
  register,
  login,
  logout,
  me,
  changePassword,
  getPublicPlatformConfig,
} = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');

router.get('/platform-config', getPublicPlatformConfig);
router.post('/register', register);
router.post('/login', login);
router.post('/logout', verifyToken, logout);
router.get('/me', verifyToken, me);
router.post('/change-password', verifyToken, changePassword);

module.exports = router;
