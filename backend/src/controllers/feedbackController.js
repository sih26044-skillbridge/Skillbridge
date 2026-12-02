const { Feedback } = require('../models');

const feedbackCategories = ['Suggestion', 'Bug Report', 'General Feedback'];

const submitFeedback = async (req, res, next) => {
  const { rating, category, message } = req.body;
  const trimmedMessage = typeof message === 'string' ? message.trim() : '';

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ detail: 'Rating must be a whole number from 1 to 5.' });
  }
  if (!feedbackCategories.includes(category)) {
    return res.status(400).json({ detail: 'Select a valid feedback category.' });
  }
  if (!trimmedMessage || trimmedMessage.length > 2000) {
    return res.status(400).json({ detail: 'Feedback must be between 1 and 2000 characters.' });
  }

  try {
    await Feedback.create({
      user: req.user._id,
      rating,
      category,
      message: trimmedMessage,
    });
    return res.status(201).json({ message: 'Thank you! Your feedback has been submitted.' });
  } catch (err) {
    return next(err);
  }
};

const listFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.find()
      .sort({ createdAt: -1 })
      .populate('user', 'username email role');
    return res.status(200).json(feedback);
  } catch (err) {
    return next(err);
  }
};

const deleteFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.findByIdAndDelete(req.params.id);
    if (!feedback) return res.status(404).json({ detail: 'Feedback not found.' });
    return res.status(200).json({ message: 'Feedback deleted.' });
  } catch (err) {
    return next(err);
  }
};

module.exports = { submitFeedback, listFeedback, deleteFeedback };
