/**
 * Global Express error handler.
 * Must be registered LAST with app.use().
 */
const errorHandler = (err, req, res, next) => {
  // Log only unexpected server errors
  if (!err.status || err.status >= 500) {
    console.error('[Error]', err.message, err.stack);
  }

  const status = err.status || 500;
  const message = err.status ? err.message : 'Internal server error.';

  res.status(status).json({ error: message });
};

module.exports = errorHandler;
