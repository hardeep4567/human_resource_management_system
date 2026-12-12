const { sendError } = require('../utils/ApiResponse');

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  const statusCode = error.statusCode || (error.code === 11000 ? 409 : error.name === 'ValidationError' ? 400 : 500);
  const message = error.message || 'Internal server error';

  if (statusCode >= 500) console.error(error);
  return sendError(res, statusCode, message);
};

module.exports = errorHandler;
