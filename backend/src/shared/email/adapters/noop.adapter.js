const EmailProvider = require('../email.interface');
const logger = require('../../utils/logger');

/**
 * Fallback adapter when no external email API key is configured.
 */
class NoopEmailAdapter extends EmailProvider {
  async send({ to, subject }) {
    logger.warn('NoopEmailAdapter skipped email delivery (provider not configured)', {
      to,
      subject,
    });
    return {
      id: null,
      skipped: true,
      provider: 'noop',
    };
  }
}

module.exports = NoopEmailAdapter;
