const express = require('express');
const router = express.Router();
const { Skill } = require('../models');

// GET /api/skills — public catalog of all skills
router.get('/', async (req, res, next) => {
  try {
    const skills = await Skill.find().sort({ name: 1 });
    return res.status(200).json(
      skills.map((s) => ({ id: s._id.toString(), name: s.name, category: s.category }))
    );
  } catch (err) {
    next(err);
  }
});

module.exports = router;
