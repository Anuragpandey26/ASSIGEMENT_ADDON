const { Resend } = require('resend');
const EmailProvider = require('../email.interface');

/**
 * Adapter wrapping the Resend SDK behind the EmailProvider interface.
 */
class ResendEmailAdapter extends EmailProvider {
  constructor({ apiKey, defaultFrom }) {
    super();
    if (!apiKey) {
      throw new Error('ResendEmailAdapter requires an apiKey');
    }
    this.client = new Resend(apiKey);
    this.defaultFrom = defaultFrom;
  }

  async send({ to, subject, html, text, from }) {
    const response = await this.client.emails.send({
      from: from || this.defaultFrom,
      to,
      subject,
      html,
      text,
    });

    if (response && response.error) {
      const err = new Error(response.error.message || 'Resend email delivery failed');
      const statusCode = response.error.statusCode;
      err.statusCode = statusCode;
      // 4xx validation/auth errors (except 429 rate-limit) are permanent and should not retry
      err.isPermanent = Boolean(statusCode && statusCode >= 400 && statusCode < 500 && statusCode !== 429);
      throw err;
    }

    return {
      id: response?.data?.id || null,
      skipped: false,
      provider: 'resend',
    };
  }
}

module.exports = ResendEmailAdapter;
