/**
 * Abstract StorageProvider interface defining persistence contract for uploaded files.
 */
class StorageProvider {
  // eslint-disable-next-line no-unused-vars
  async save(file, folder = 'general') {
    throw new Error(`${this.constructor.name} must implement save(file, folder)`);
  }
}

module.exports = StorageProvider;
