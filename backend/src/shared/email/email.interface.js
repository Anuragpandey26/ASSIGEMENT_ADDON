/**
 * Abstract EmailProvider interface defining the transport contract for email adapters.
 */
class EmailProvider {
  // eslint-disable-next-line no-unused-vars
  async send({ to, subject, html, text }) {
    throw new Error(`${this.constructor.name} must implement send({ to, subject, html, text })`);
  }
}

module.exports = EmailProvider;
