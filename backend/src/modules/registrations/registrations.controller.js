const asyncHandler = require('../../shared/utils/asyncHandler');
const registrationsService = require('./registrations.service');

const getStats = asyncHandler(async (req, res) => {
  const data = await registrationsService.getEventRegistrationStats(
    req.params.eventId,
    req.org.id
  );
  res.json({
    success: true,
    data,
  });
});

const listParticipants = asyncHandler(async (req, res) => {
  const data = await registrationsService.listEventParticipants(
    req.params.eventId,
    req.org.id,
    req.query
  );
  res.json({
    success: true,
    data,
  });
});

const getParticipant = asyncHandler(async (req, res) => {
  const data = await registrationsService.getParticipantDetails(
    req.params.eventId,
    req.params.regId,
    req.org.id
  );
  res.json({
    success: true,
    data,
  });
});

const exportCsv = asyncHandler(async (req, res) => {
  const { filename, csv } = await registrationsService.exportEventParticipantsCsv(
    req.params.eventId,
    req.org.id,
    req.query
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.status(200).send(csv);
});

module.exports = {
  getStats,
  listParticipants,
  getParticipant,
  exportCsv,
};
