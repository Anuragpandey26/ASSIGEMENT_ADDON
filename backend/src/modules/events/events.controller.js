const asyncHandler = require('../../shared/utils/asyncHandler');
const eventsService = require('./events.service');

const list = asyncHandler(async (req, res) => {
  const events = await eventsService.listOrganizationEvents(req.org.id, req.query);
  res.json({
    success: true,
    data: { events },
  });
});

const getById = asyncHandler(async (req, res) => {
  const event = await eventsService.getOrganizationEvent(req.params.eventId, req.org.id);
  res.json({
    success: true,
    data: { event },
  });
});

const create = asyncHandler(async (req, res) => {
  const event = await eventsService.createEvent(req.org.id, req.body, req.files);
  res.status(201).json({
    success: true,
    data: { event },
  });
});

const update = asyncHandler(async (req, res) => {
  const event = await eventsService.updateEvent(
    req.params.eventId,
    req.org.id,
    req.body,
    req.files
  );
  res.json({
    success: true,
    data: { event },
  });
});

const updateStatus = asyncHandler(async (req, res) => {
  const event = await eventsService.updateEventStatus(
    req.params.eventId,
    req.org.id,
    req.body.status
  );
  res.json({
    success: true,
    data: { event },
  });
});

const remove = asyncHandler(async (req, res) => {
  await eventsService.deleteEvent(req.params.eventId, req.org.id);
  res.json({
    success: true,
    data: { message: 'Event deleted successfully' },
  });
});

module.exports = {
  list,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
