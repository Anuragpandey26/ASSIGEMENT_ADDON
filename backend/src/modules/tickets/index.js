const router = require('./tickets.routes');
const ticketsRepository = require('./tickets.repository');
const ticketsService = require('./tickets.service');

module.exports = {
  router,
  getTicketsForEvent: ticketsRepository.findTicketsByEventId,
  computeAvailability: ticketsService.computeAvailability,
  autoCloseExpiredEvents: ticketsRepository.autoCloseExpiredEvents,
};
