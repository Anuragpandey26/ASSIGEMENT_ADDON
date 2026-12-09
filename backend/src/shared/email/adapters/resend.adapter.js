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
      throw new Error(response.error.message || 'Resend email delivery failed');
    }

    return {
      id: response?.data?.id || null,
      skipped: false,
      provider: 'resend',
    };
  }
}

module.exports = ResendEmailAdapter;
