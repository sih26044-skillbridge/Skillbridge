
const {
  createRoadmap,
  getRoadmaps,
  updateMilestone,
} = require('../services/roadmapService');

const create = async (req, res, next) => {
  try {
    const { job_id } = req.body;

    if (!job_id) {
      return res.status(400).json({
        detail: 'Target job ID is required.',
      });
    }

    const result = await createRoadmap(req.user._id, job_id);

    return res.status(result.created ? 201 : 200).json({
      message: result.created
        ? 'Learning roadmap generated successfully.'
        : 'Existing learning roadmap retrieved successfully.',
      roadmap: result.roadmap,
    });
  } catch (err) {
    next(err);
  }
};

const getAll = async (req, res, next) => {
  try {
    const roadmaps = await getRoadmaps(req.user._id);

    return res.status(200).json({
      count: roadmaps.length,
      roadmaps,
    });
  } catch (err) {
    next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const { status } = req.body;
    const { id, milestoneId } = req.params;

    if (!['pending', 'completed'].includes(status)) {
      return res.status(400).json({
        detail: 'Status must be pending or completed.',
      });
    }

    const roadmap = await updateMilestone(
      req.user._id,
      id,
      milestoneId,
      status
    );

    return res.status(200).json({
      message: 'Milestone updated successfully.',
      roadmap,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  create,
  getAll,
  update,
};
