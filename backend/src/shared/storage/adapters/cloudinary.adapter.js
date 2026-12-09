const cloudinary = require('cloudinary').v2;
const StorageProvider = require('../storage.interface');

/**
 * Adapter uploading buffered files to Cloudinary.
 */
class CloudinaryStorageAdapter extends StorageProvider {
  constructor({ cloudName, apiKey, apiSecret }) {
    super();
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
    });
  }

  async save(file, folder = 'general') {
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
}

module.exports = CloudinaryStorageAdapter;
