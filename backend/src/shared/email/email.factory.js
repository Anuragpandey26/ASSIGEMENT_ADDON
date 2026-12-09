const env = require('../../config/env');
const ResendEmailAdapter = require('./adapters/resend.adapter');
const NoopEmailAdapter = require('./adapters/noop.adapter');

let providerInstance = null;

/**
 * Factory creating the configured EmailProvider adapter.
 */
function createEmailProvider(driver, config = {}) {
  if (driver === 'resend' && config.apiKey) {
    return new ResendEmailAdapter({
      apiKey: config.apiKey,
      defaultFrom: config.defaultFrom || env.EMAIL_FROM,
    });
  }
  return new NoopEmailAdapter();
}

/**
 * Singleton accessor for the active EmailProvider instance.
 */
function getEmailProvider() {
  if (!providerInstance) {
    const driver = env.RESEND_API_KEY ? 'resend' : 'noop';
    providerInstance = createEmailProvider(driver, {
      apiKey: env.RESEND_API_KEY,
      defaultFrom: env.EMAIL_FROM,
    });
  }
  return providerInstance;
}

module.exports = {
  createEmailProvider,
  getEmailProvider,
};
