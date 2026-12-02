const { Feedback } = require('../models');
const { parseListQuery, buildPaginatedResponse, recordAdminAction } = require('../utils/adminHelpers');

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
    const query = req.query || {};
    const { hasPagination, page, limit, dateRange } = parseListQuery(query);
    const hasCustomFilter = Boolean(
      hasPagination ||
        query.category ||
        query.rating ||
        query.search ||
        query.sort ||
        dateRange
    );

    if (!hasCustomFilter) {
      const feedback = await Feedback.find()
        .sort({ createdAt: -1 })
        .populate('user', 'username email role');
      return res.status(200).json(feedback);
    }

    const filter = {};
    if (query.category && query.category !== 'All') {
      filter.category = query.category;
    }
    if (query.rating && query.rating !== 'All') {
      const ratingNum = parseInt(query.rating, 10);
      if (Number.isInteger(ratingNum)) filter.rating = ratingNum;
    }
    if (dateRange) {
      filter.createdAt = dateRange;
    }

    const sortKey = query.sort || 'newest';
    const sortSpec =
      sortKey === 'oldest'
        ? { createdAt: 1 }
        : sortKey === 'highest_rating'
          ? { rating: -1, createdAt: -1 }
          : sortKey === 'lowest_rating'
            ? { rating: 1, createdAt: -1 }
            : { createdAt: -1 };

    let feedback = await Feedback.find(filter)
      .sort(sortSpec)
      .populate('user', 'username email role');

    const q = (query.search || '').trim().toLowerCase();
    if (q) {
      feedback = feedback.filter(
        (entry) =>
          (entry.message || '').toLowerCase().includes(q) ||
          (entry.user?.username || '').toLowerCase().includes(q) ||
          (entry.user?.email || '').toLowerCase().includes(q)
      );
    }

    if (!hasPagination) {
      return res.status(200).json(feedback);
    }
    return res.status(200).json(buildPaginatedResponse(feedback, { hasPagination, page, limit }));
  } catch (err) {
    return next(err);
  }
};

const deleteFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.findByIdAndDelete(req.params.id);
    if (!feedback) return res.status(404).json({ detail: 'Feedback not found.' });
    await recordAdminAction({
      req,
      action: 'feedback_delete',
      targetType: 'feedback',
      targetId: req.params.id,
      targetLabel: feedback.category || 'Feedback',
      details: feedback.message ? feedback.message.slice(0, 120) : '',
    });
    return res.status(200).json({ message: 'Feedback deleted.' });
  } catch (err) {
    return next(err);
  }
};

module.exports = { submitFeedback, listFeedback, deleteFeedback };
