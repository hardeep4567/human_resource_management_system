const cloudinary = require('cloudinary').v2;
const { createHttpError } = require('../utils/http');

function getCloudinaryClient() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw createHttpError(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
      503
    );
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });

  return cloudinary;
}

async function uploadProfilePhoto(buffer) {
  const client = getCloudinaryClient();

  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream({
      folder: 'hrms/profile-photos',
      resource_type: 'image',
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
      transformation: [{ width: 512, height: 512, crop: 'limit' }],
    }, (error, result) => {
      if (error) {
        return reject(createHttpError('Cloudinary profile photo upload failed', 502));
      }

      if (!result?.secure_url || !result.public_id) {
        return reject(createHttpError('Cloudinary returned an invalid photo response', 502));
      }

      return resolve({
        photoUrl: result.secure_url,
        photoPublicId: result.public_id,
      });
    });

    stream.end(buffer);
  });
}

async function deleteProfilePhoto(publicId) {
  const client = getCloudinaryClient();
  const result = await client.uploader.destroy(publicId, {
    resource_type: 'image',
    invalidate: true,
  });

  if (!['ok', 'not found'].includes(result.result)) {
    throw createHttpError('Cloudinary could not delete the previous profile photo', 502);
  }
}

module.exports = {
  uploadProfilePhoto,
  deleteProfilePhoto,
};
