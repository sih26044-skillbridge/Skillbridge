const express = require('express');
const router = express.Router();

const { verifyToken } = require('../middleware/auth');
const { requireStudent } = require('../middleware/roles');

const {
  create,
  getAll,
  update,
} = require('../controllers/roadmapController');

router.use(verifyToken, requireStudent);

router.post('/', create);
router.get('/', getAll);
router.patch('/:id/milestones/:milestoneId', update);

module.exports = router;