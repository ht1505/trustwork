/**
 * Global Express error handler.
 * Reads err.statusCode (defaults to 500) and returns a consistent JSON shape.
 * In development mode, the stack trace is included for debugging.
 */
function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Something went wrong';

  const payload = {
    success: false,
    message,
  };

  if (process.env.NODE_ENV === 'development') {
    payload.stack = err.stack;
  }

  console.error(`[Error] ${statusCode} — ${message}`);
  return res.status(statusCode).json(payload);
}

module.exports = errorHandler;
