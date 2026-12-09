const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

function renderBaseEmailLayout({ title, bodyHtml, footerNote = 'Powered by EventCraft' }) {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background-color:#f8fafc;font-family:Inter,Arial,sans-serif;color:#0f172a;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#4f46e5;color:#ffffff;padding:20px 24px;">
        <h1 style="margin:0;font-size:20px;font-weight:700;">${escapeHtml(title)}</h1>
      </div>
      <div style="padding:24px;">
        ${bodyHtml}
      </div>
      <div style="padding:14px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
        ${escapeHtml(footerNote)}
      </div>
    </div>
  </body>
</html>`;
}

module.exports = {
  escapeHtml,
  renderBaseEmailLayout,
};
