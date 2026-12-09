const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cloudinary = require('cloudinary').v2;
const env = require('./env');
const { BadRequestError } = require('../shared/errors/AppError');
const logger = require('../shared/utils/logger');

const LOCAL_UPLOAD_DIR = path.resolve(__dirname, '../../uploads');

function hasCloudinaryConfig() {
  return Boolean(
    env.STORAGE_DRIVER === 'cloudinary' &&
      env.CLOUDINARY_CLOUD_NAME &&
      env.CLOUDINARY_API_KEY &&
      env.CLOUDINARY_API_SECRET
  );
}

if (hasCloudinaryConfig()) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

/**
 * Persists an uploaded file buffer using Cloudinary (if configured) or local disk fallback.
 */
async function saveUploadedFile(file, folder = 'general') {
  if (!file || !file.buffer) {
    throw new BadRequestError('No file provided');
  }

  if (hasCloudinaryConfig()) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: `event_platform/${folder}`, resource_type: 'auto' },
        (error, uploaded) => {
          if (error) return reject(error);
          return resolve(uploaded);
        }
      );
      stream.end(file.buffer);
    });
    return {
      url: result.secure_url,
      provider: 'cloudinary',
      publicId: result.public_id,
    };
  }

  const targetDir = logger.ensureDir(path.join(LOCAL_UPLOAD_DIR, folder));
  const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(targetDir, filename);

  await fs.promises.writeFile(fullPath, file.buffer);
  return {
    url: `/uploads/${folder}/${filename}`,
    provider: 'local',
    publicId: `${folder}/${filename}`,
  };
}

module.exports = {
  LOCAL_UPLOAD_DIR,
  saveUploadedFile,
};
