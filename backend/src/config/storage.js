const { BadRequestError } = require('../shared/errors/AppError');
const { LOCAL_UPLOAD_DIR, getStorageProvider } = require('../shared/storage/storage.factory');

/**
 * Facade persisting an uploaded Multer file via the active StorageProvider strategy.
 */
async function saveUploadedFile(file, folder = 'general') {
  if (!file || !file.buffer) {
    throw new BadRequestError('No file provided');
  }
  return getStorageProvider().save(file, folder);
}

module.exports = {
  LOCAL_UPLOAD_DIR,
  saveUploadedFile,
};
