const multer = require('multer');
const { BadRequestError } = require('../errors/AppError');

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

/**
 * Factory creating a memory-buffered Multer middleware with MIME and size validation.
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

const imageUploader = createUploadMiddleware({ allowDocuments: false, maxSizeMb: 5 });
const documentUploader = createUploadMiddleware({ allowDocuments: true, maxSizeMb: 5 });

function uploadSingleImage(fieldName = 'image') {
  return imageUploader.single(fieldName);
}

const uploadEventMedia = imageUploader.fields([
  { name: 'banner', maxCount: 1 },
  { name: 'logo', maxCount: 1 },
  { name: 'gallery', maxCount: 5 },
]);

const uploadRegistrationFiles = documentUploader.any();

module.exports = {
  ALLOWED_IMAGE_MIMES,
  ALLOWED_DOC_MIMES,
  createUploadMiddleware,
  uploadSingleImage,
  uploadEventMedia,
  uploadRegistrationFiles,
};
