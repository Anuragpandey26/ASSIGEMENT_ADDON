const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const env = require('./env');
const { BadRequestError } = require('../shared/errors/AppError');
const logger = require('../shared/utils/logger');

const LOCAL_UPLOAD_DIR = path.resolve(__dirname, '../../uploads');

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_DOC_MIMES = new Set([
  ...ALLOWED_IMAGE_MIMES,
  'application/pdf',
]);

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
 * Multer memory storage middleware so Strategy decides local disk vs Cloudinary persistence.
 */
function createUploadMiddleware({ allowDocuments = false, maxSizeMb = 5 } = {}) {
  const allowed = allowDocuments ? ALLOWED_DOC_MIMES : ALLOWED_IMAGE_MIMES;
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxSizeMb * 1024 * 1024 },
    fileFilter(_req, file, cb) {
      if (!allowed.has(file.mimetype)) {
        return cb(new BadRequestError(`Unsupported file type: ${file.mimetype}`));
      }
      return cb(null, true);
    },
  });
}

/**
 * Persists an uploaded Multer file using Cloudinary (if configured) or local disk fallback.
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
  createUploadMiddleware,
  saveUploadedFile,
};
