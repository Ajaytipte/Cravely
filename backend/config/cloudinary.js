const cloudinary = require('cloudinary').v2;
const logger = require('../utils/logger');

const isConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  logger.info('Cloudinary configured for media uploads');
} else {
  logger.info('Cloudinary keys not set; using local /uploads storage for media');
}

async function uploadImage(filePath, folder = 'cravely') {
  if (!isConfigured) {
    return { url: filePath, publicId: null };
  }
  const result = await cloudinary.uploader.upload(filePath, {
    folder,
    resource_type: 'image',
  });
  return { url: result.secure_url, publicId: result.public_id };
}

module.exports = { cloudinary, isConfigured, uploadImage };
