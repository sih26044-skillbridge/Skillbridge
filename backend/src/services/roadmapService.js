
const mongoose = require('mongoose');

const {
  Roadmap,
  StudentProfile,
  StudentSkill,
  Job,
} = require('../models');

const { calculateMatch } = require('./matcher');

function generateMilestones(missingSkills) {
  return missingSkills.map((skillName, index) => ({
    skillName,
    title: `Learn ${skillName}`,
    description: `Build your understanding of ${skillName} and practice it with a small hands-on task.`,
    resourceUrl: `https://www.google.com/search?q=${encodeURIComponent(
      skillName + ' official documentation tutorial'
    )}`,
    order: index + 1,
    status: 'pending',
    completedAt: null,
  }));
}

async function createRoadmap(userId, jobId) {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    const error = new Error('Invalid target job ID.');
    error.statusCode = 400;
    throw error;
  }

  const profile = await StudentProfile.findOne({ user: userId });

  if (!profile) {
    const error = new Error('Student profile not found.');
    error.statusCode = 404;
    throw error;
  }

  // Return existing roadmap without resetting progress
  const existingRoadmap = await Roadmap.findOne({
    studentProfile: profile._id,
    job: jobId,
  });

  if (existingRoadmap) {
    return {
      roadmap: existingRoadmap,
      created: false,
    };
  }

  const job = await Job.findOne({
    _id: jobId,
    isActive: true,
  }).populate('requiredSkills');

  if (!job) {
    const error = new Error('Target job not found.');
    error.statusCode = 404;
    throw error;
  }

  const studentSkills = await StudentSkill.find({
    studentProfile: profile._id,
  }).populate('skill');

  const studentSkillNames = studentSkills
    .map((item) => item.skill?.name)
    .filter(Boolean);

  const requiredSkillNames = job.requiredSkills
    .map((skill) => skill.name)
    .filter(Boolean);

  if (requiredSkillNames.length === 0) {
    const error = new Error('This job has no required skills.');
    error.statusCode = 400;
    throw error;
  }

  const matchResult = calculateMatch(
    studentSkillNames,
    requiredSkillNames
  );

  const milestones = generateMilestones(
    matchResult.missing_skills
  );

  const initialProgress = milestones.length === 0 ? 100 : 0;

  try {
    const roadmap = await Roadmap.create({
      studentProfile: profile._id,
      job: job._id,
      targetTitle: job.title,
      companyName: job.companyName,
      matchScore: matchResult.match_score,
      matchedSkills: matchResult.matched_skills,
      missingSkills: matchResult.missing_skills,
      milestones,
      progress: initialProgress,
    });

    return {
      roadmap,
      created: true,
    };
  } catch (error) {
    // Handle concurrent duplicate creation
    if (error.code === 11000) {
      const roadmap = await Roadmap.findOne({
        studentProfile: profile._id,
        job: jobId,
      });

      if (roadmap) {
        return {
          roadmap,
          created: false,
        };
      }
    }

    throw error;
  }
}

async function getRoadmaps(userId) {
  const profile = await StudentProfile.findOne({ user: userId });

  if (!profile) {
    return [];
  }

  return Roadmap.find({
    studentProfile: profile._id,
  }).sort({ updatedAt: -1 });
}

async function updateMilestone(userId, roadmapId, milestoneId, status) {
  if (
    !mongoose.Types.ObjectId.isValid(roadmapId) ||
    !mongoose.Types.ObjectId.isValid(milestoneId)
  ) {
    const error = new Error('Invalid roadmap or milestone ID.');
    error.statusCode = 400;
    throw error;
  }

  const profile = await StudentProfile.findOne({ user: userId });

  if (!profile) {
    const error = new Error('Student profile not found.');
    error.statusCode = 404;
    throw error;
  }

  const roadmap = await Roadmap.findOne({
    _id: roadmapId,
    studentProfile: profile._id,
  });

  if (!roadmap) {
    const error = new Error('Roadmap not found.');
    error.statusCode = 404;
    throw error;
  }

  const milestone = roadmap.milestones.id(milestoneId);

  if (!milestone) {
    const error = new Error('Milestone not found.');
    error.statusCode = 404;
    throw error;
  }

  milestone.status = status;
  milestone.completedAt =
    status === 'completed' ? new Date() : null;

  const totalMilestones = roadmap.milestones.length;

  const completedMilestones = roadmap.milestones.filter(
    (item) => item.status === 'completed'
  ).length;

  roadmap.progress = totalMilestones
    ? Math.round((completedMilestones / totalMilestones) * 100)
    : 100;

  await roadmap.save();

  return roadmap;
}

module.exports = {
  createRoadmap,
  getRoadmaps,
  updateMilestone,
};
