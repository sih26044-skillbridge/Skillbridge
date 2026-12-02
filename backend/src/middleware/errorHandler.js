/**
 * Centralized error handling middleware.
 * Returns consistent JSON error responses across all endpoints.
 */
const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message || err);

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(400).json({ detail: `A record with this ${field} already exists.` });
  }
  if (err.name === 'CastError') {
    return res.status(404).json({ detail: 'Record not found.' });
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ detail: 'Uploaded file exceeds the allowed size limit.' });
  }

  const status = err.status || err.statusCode || 500;
  const message = err.message || 'An unexpected error occurred.';

  res.status(status).json({ detail: message });
};

module.exports = errorHandler;
