const validate = (validator) => (req, res, next) => {
  const result = validator(req);
  if (result) return res.status(result.statusCode || 400).json({ success: false, message: result.message });
  return next();
};

module.exports = validate;
