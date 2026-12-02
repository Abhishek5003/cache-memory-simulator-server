/**
 * 404 Not Found middleware for unmatched routes.
 */
const notFoundHandler = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

/**
 * Centralized Express error handler.
 */
const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode || (err.name === 'CastError' ? 400 : 500);
  const message =
    err.name === 'CastError'
      ? 'Invalid simulation ID format.'
      : err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = { notFoundHandler, errorHandler };
