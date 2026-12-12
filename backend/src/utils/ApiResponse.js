const sendSuccess = (res, { statusCode = 200, data, message, extra = {} } = {}) => {
  const body = { success: true, ...extra };

  if (typeof data !== 'undefined') body.data = data;
  if (message) body.message = message;

  return res.status(statusCode).json(body);
};

const sendError = (res, statusCode, message, extra = {}) => res.status(statusCode).json({
  success: false,
  message,
  ...extra,
});

module.exports = { sendSuccess, sendError };
