const asyncHandler = require('../../shared/utils/asyncHandler');
const publicEventsService = require('./publicEvents.service');

const getEventBySlug = asyncHandler(async (req, res) => {
  const data = await publicEventsService.getPublicEventDetails(req.params.slug);
  res.json({
    success: true,
    data,
  });
});

const register = asyncHandler(async (req, res) => {
  const data = await publicEventsService.registerParticipant(
    req.params.slug,
    req.body,
    req.files
  );
  res.status(201).json({
    success: true,
    data,
  });
});

const getConfirmation = asyncHandler(async (req, res) => {
  const data = await publicEventsService.getConfirmationDetails(
    req.params.code,
    req.query.token
  );
  res.json({
    success: true,
    data,
  });
});

const getTicketHtml = asyncHandler(async (req, res) => {
  const { filename, html } = await publicEventsService.getTicketPassHtml(
    req.params.code,
    req.query.token,
    { autoprint: req.query.autoprint }
  );

  // Allow inline styles/print trigger inside standalone HTML ticket view
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; script-src-attr 'unsafe-inline'"
  );
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (req.query.download === '1') {
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  }
  res.status(200).send(html);
});

const reportEvent = asyncHandler(async (req, res) => {
  const report = await publicEventsService.reportPublicEvent(req.params.slug, req.body);
  res.status(201).json({
    success: true,
    data: { report },
  });
});

module.exports = {
  getEventBySlug,
  register,
  getConfirmation,
  getTicketHtml,
  reportEvent,
};
