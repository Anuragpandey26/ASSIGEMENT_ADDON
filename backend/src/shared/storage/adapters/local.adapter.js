const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const StorageProvider = require('../storage.interface');
const logger = require('../../utils/logger');

const LOCAL_UPLOAD_DIR = path.resolve(__dirname, '../../../../uploads');

/**
 * Adapter persisting uploaded file buffers to local disk under /uploads.
 */
class LocalStorageAdapter extends StorageProvider {
  constructor(baseDir = LOCAL_UPLOAD_DIR) {
    super();
    this.baseDir = baseDir;
  }

  async save(file, folder = 'general') {
    const targetDir = logger.ensureDir(path.join(this.baseDir, folder));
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
}

module.exports = {
  LocalStorageAdapter,
  LOCAL_UPLOAD_DIR,
};
