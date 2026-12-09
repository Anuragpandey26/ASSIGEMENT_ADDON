const { generateQrDataUrl } = require('../utils/qr');
const { getEmailProvider } = require('./email.factory');
const {
  buildRegistrationConfirmationTemplate,
} = require('./templates/registrationConfirmation.template');

/**
 * Coordinates template rendering and delivery through the configured EmailProvider adapter.
 */
async function sendRegistrationConfirmation(payload, provider = getEmailProvider()) {
  const qrDataUrl = await generateQrDataUrl(
    JSON.stringify({ code: payload.registrationCode, token: payload.qrToken })
  );

  const rendered = buildRegistrationConfirmationTemplate({
    ...payload,
    qrDataUrl,
  });

  return provider.send({
    to: payload.participantEmail,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  });
}

module.exports = {
  sendRegistrationConfirmation,
};
