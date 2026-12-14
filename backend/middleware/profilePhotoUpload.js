const multer = require('multer');
const { sendError } = require('../utils/http');

const acceptedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const profilePhotoUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter(req, file, callback) {
    if (!acceptedImageTypes.has(file.mimetype)) {
      return callback(new Error('Choose a JPG, PNG, or WebP image.'));
    }

    return callback(null, true);
  },
});

function handleProfilePhotoUploadError(error, req, res, next) {
  if (!error) return next();

  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return sendError(res, 413, 'Profile photos must be 5 MB or smaller');
  }

  if (error instanceof multer.MulterError) {
    return sendError(res, 400, 'Invalid profile photo upload');
  }

  return sendError(res, 400, error.message || 'Invalid profile photo upload');
}

module.exports = {
  profilePhotoUpload,
  handleProfilePhotoUploadError,
};
