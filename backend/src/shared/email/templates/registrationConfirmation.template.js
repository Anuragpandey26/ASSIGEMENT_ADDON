const { escapeHtml } = require('../../utils/html');
const { renderBaseEmailLayout } = require('./base.layout');

/**
 * Pure template builder returning { subject, html, text } for participant registration confirmation.
 */
function buildRegistrationConfirmationTemplate({
  participantName,
  eventTitle,
  registrationCode,
  ticketCategoryName,
  eventDate,
  startTime,
  mode,
  venueName,
  qrDataUrl,
  confirmationUrl,
}) {
  const safeName = escapeHtml(participantName);
  const safeTitle = escapeHtml(eventTitle);
  const safeCode = escapeHtml(registrationCode);
  const safeTicket = escapeHtml(ticketCategoryName);
  const safeDate = escapeHtml(String(eventDate || '').slice(0, 10));
  const safeTime = escapeHtml(String(startTime || '').slice(0, 5));
  const safeLocation = escapeHtml(mode === 'online' ? 'Online Event' : venueName || mode);

  const safeConfirmUrl =
    confirmationUrl && /^https?:\/\//i.test(confirmationUrl) ? escapeHtml(confirmationUrl) : '';

  const bodyHtml = `
    <p style="margin:0 0 16px;color:#334155;font-size:15px;">
      Hi <strong>${safeName}</strong>, your registration for <strong>${safeTitle}</strong> is confirmed.
    </p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px;margin-bottom:18px;font-size:14px;">
      <p style="margin:4px 0;"><strong>Registration ID:</strong> ${safeCode}</p>
      <p style="margin:4px 0;"><strong>Ticket Category:</strong> ${safeTicket} (Free)</p>
      <p style="margin:4px 0;"><strong>Date &amp; Time:</strong> ${safeDate} at ${safeTime}</p>
      <p style="margin:4px 0;"><strong>Location:</strong> ${safeLocation}</p>
    </div>
    <p style="margin:0 0 12px;font-size:14px;color:#334155;">
      Present this QR pass at check-in or download your ticket online:
    </p>
    ${
      qrDataUrl
        ? `<img src="${qrDataUrl}" alt="Ticket QR Code" style="width:180px;height:180px;border:1px solid #e2e8f0;border-radius:8px;display:block;" />`
        : ''
    }
    ${
      safeConfirmUrl
        ? `<p style="margin:18px 0 0;"><a href="${safeConfirmUrl}" style="display:inline-block;padding:10px 16px;background:#4f46e5;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">View &amp; Download Ticket</a></p>`
        : ''
    }
  `;

  return {
    subject: `Ticket Confirmed: ${eventTitle} (${registrationCode})`,
    html: renderBaseEmailLayout({
      title: 'Registration Confirmed!',
      bodyHtml,
    }),
    text: `Registration Confirmed for ${eventTitle}. Registration ID: ${registrationCode}. Ticket: ${ticketCategoryName}. Date: ${String(eventDate || '').slice(0, 10)} ${String(startTime || '').slice(0, 5)}.`,
  };
}

module.exports = {
  buildRegistrationConfirmationTemplate,
};
