const env = require('../../config/env');
const CloudinaryStorageAdapter = require('./adapters/cloudinary.adapter');
const { LocalStorageAdapter, LOCAL_UPLOAD_DIR } = require('./adapters/local.adapter');

let storageInstance = null;

function createStorageProvider(driver, config = {}) {
  if (
    driver === 'cloudinary' &&
    config.cloudName &&
    config.apiKey &&
    config.apiSecret
  ) {
    return new CloudinaryStorageAdapter(config);
  }
  return new LocalStorageAdapter(LOCAL_UPLOAD_DIR);
}

function getStorageProvider() {
  if (!storageInstance) {
    storageInstance = createStorageProvider(env.STORAGE_DRIVER, {
      cloudName: env.CLOUDINARY_CLOUD_NAME,
      apiKey: env.CLOUDINARY_API_KEY,
      apiSecret: env.CLOUDINARY_API_SECRET,
    });
  }
  return storageInstance;
}

module.exports = {
  LOCAL_UPLOAD_DIR,
  createStorageProvider,
  getStorageProvider,
};
