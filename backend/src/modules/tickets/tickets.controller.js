const asyncHandler = require('../../shared/utils/asyncHandler');
const ticketsService = require('./tickets.service');

const getTickets = asyncHandler(async (req, res) => {
  const data = await ticketsService.getTicketConfiguration(req.params.eventId, req.org.id);
  res.json({
    success: true,
    data,
  });
});

const updateSettings = asyncHandler(async (req, res) => {
  const settings = await ticketsService.updateCapacitySettings(
    req.params.eventId,
    req.org.id,
    req.body
  );
  res.json({
    success: true,
    data: { settings },
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const category = await ticketsService.createTicketCategory(
    req.params.eventId,
    req.org.id,
    req.body
  );
  res.status(201).json({
    success: true,
    data: { category },
  });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await ticketsService.updateTicketCategory(
    req.params.eventId,
    req.params.ticketId,
    req.org.id,
    req.body
  );
  res.json({
    success: true,
    data: { category },
  });
});

const deleteCategory = asyncHandler(async (req, res) => {
  await ticketsService.deleteTicketCategory(
    req.params.eventId,
    req.params.ticketId,
    req.org.id
  );
  res.json({
    success: true,
    data: { message: 'Ticket category deleted' },
  });
});

module.exports = {
  getTickets,
  updateSettings,
  createCategory,
  updateCategory,
  deleteCategory,
};
