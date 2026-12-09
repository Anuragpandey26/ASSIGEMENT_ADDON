const { escapeHtml } = require('../email/templates/base.layout');

/**
 * Pure dynamic HTML/CSS printable & Save-to-PDF ticket template (zero PDF libraries).
 */
function buildTicketPassHtml({
  registration_code,
  participant_name,
  participant_email,
  participant_phone,
  ticket_category_name,
  event_title,
  event_date,
  end_date,
  start_time,
  end_time,
  mode,
  venue_name,
  venue_address,
  online_meeting_url,
  organization_name,
  qrDataUrl,
  autoPrint = false,
}) {
  const safeCode = escapeHtml(registration_code);
  const safeName = escapeHtml(participant_name);
  const safeEmail = escapeHtml(participant_email);
  const safePhone = escapeHtml(participant_phone || 'N/A');
  const safeTicket = escapeHtml(ticket_category_name);
  const safeTitle = escapeHtml(event_title);
  const safeOrg = escapeHtml(organization_name);
  const safeDate = escapeHtml(
    end_date && end_date !== event_date ? `${event_date} to ${end_date}` : event_date
  );
  const safeTime = escapeHtml(`${String(start_time || '').slice(0, 5)} – ${String(end_time || '').slice(0, 5)}`);
  const safeMode = escapeHtml(String(mode || 'offline').toUpperCase());
  const safeLocation = escapeHtml(
    mode === 'online'
      ? online_meeting_url || 'Online Event'
      : [venue_name, venue_address].filter(Boolean).join(', ') || 'Venue TBA'
  );

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Ticket ${safeCode} — ${safeTitle}</title>
    <style>
      @page {
        size: A4;
        margin: 14mm;
      }
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        padding: 24px;
        font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #f1f5f9;
        color: #0f172a;
      }
      .toolbar {
        max-width: 720px;
        margin: 0 auto 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
      }
      .btn {
        appearance: none;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        padding: 10px 16px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .btn-primary {
        background: #4f46e5;
        border-color: #4f46e5;
        color: #ffffff;
      }
      .ticket {
        max-width: 720px;
        margin: 0 auto;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-radius: 16px;
        overflow: hidden;
        box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);
      }
      .ticket-header {
        background: linear-gradient(135deg, #4f46e5, #1e293b);
        color: #ffffff;
        padding: 24px 28px;
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
      }
      .org-label {
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        opacity: 0.85;
        margin: 0 0 6px;
      }
      .event-title {
        font-size: 24px;
        font-weight: 800;
        margin: 0;
        line-height: 1.2;
      }
      .badge {
        display: inline-block;
        padding: 5px 12px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
        background: #f59e0b;
        color: #0f172a;
        white-space: nowrap;
      }
      .ticket-body {
        display: grid;
        grid-template-columns: 1fr 220px;
      }
      .details {
        padding: 24px 28px;
        border-right: 2px dashed #cbd5e1;
      }
      .grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
      }
      .field-label {
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #64748b;
        margin: 0 0 4px;
      }
      .field-value {
        font-size: 14px;
        font-weight: 600;
        color: #0f172a;
        margin: 0;
        word-break: break-word;
      }
      .mono {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      }
      .qr-stub {
        padding: 24px 20px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background: #f8fafc;
        text-align: center;
      }
      .qr-stub img {
        width: 164px;
        height: 164px;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        background: #ffffff;
        padding: 6px;
      }
      .ticket-footer {
        padding: 12px 28px;
        background: #f8fafc;
        border-top: 1px solid #e2e8f0;
        font-size: 12px;
        color: #64748b;
        display: flex;
        justify-content: space-between;
      }
      @media (max-width: 640px) {
        .ticket-body {
          grid-template-columns: 1fr;
        }
        .details {
          border-right: none;
          border-bottom: 2px dashed #cbd5e1;
        }
      }
      @media print {
        body {
          background: #ffffff;
          padding: 0;
        }
        .no-print {
          display: none !important;
        }
        .ticket {
          box-shadow: none;
          border: 1px solid #94a3b8;
        }
      }
    </style>
  </head>
  <body>
    <div class="toolbar no-print">
      <span style="font-size:13px;color:#475569;">Use Print &rarr; Save as PDF to export as PDF</span>
      <button type="button" class="btn btn-primary" onclick="window.print()">Print / Save as PDF</button>
    </div>

    <article class="ticket">
      <header class="ticket-header">
        <div>
          <p class="org-label">${safeOrg} &middot; ${safeMode}</p>
          <h1 class="event-title">${safeTitle}</h1>
        </div>
        <span class="badge">${safeTicket} (Free)</span>
      </header>

      <div class="ticket-body">
        <div class="details">
          <div class="grid">
            <div>
              <p class="field-label">Attendee</p>
              <p class="field-value">${safeName}</p>
            </div>
            <div>
              <p class="field-label">Registration ID</p>
              <p class="field-value mono">${safeCode}</p>
            </div>
            <div>
              <p class="field-label">Email</p>
              <p class="field-value">${safeEmail}</p>
            </div>
            <div>
              <p class="field-label">Phone</p>
              <p class="field-value">${safePhone}</p>
            </div>
            <div>
              <p class="field-label">Date</p>
              <p class="field-value">${safeDate}</p>
            </div>
            <div>
              <p class="field-label">Time</p>
              <p class="field-value">${safeTime}</p>
            </div>
            <div style="grid-column: 1 / -1;">
              <p class="field-label">Location / Access</p>
              <p class="field-value">${safeLocation}</p>
            </div>
          </div>
        </div>

        <aside class="qr-stub">
          <img src="${qrDataUrl}" alt="Ticket QR Code" />
          <p class="field-label" style="margin-top:10px;">Scan at Check-In</p>
          <p class="field-value mono" style="font-size:12px;">${safeCode}</p>
        </aside>
      </div>

      <footer class="ticket-footer">
        <span>Status: Confirmed</span>
        <span>EventCraft Digital Pass</span>
      </footer>
    </article>

    ${autoPrint ? '<script>window.addEventListener("load", function () { window.print(); });</script>' : ''}
  </body>
</html>`;
}

module.exports = {
  buildTicketPassHtml,
};
