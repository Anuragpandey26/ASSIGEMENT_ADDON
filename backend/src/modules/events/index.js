const router = require('./events.routes');
const eventsService = require('./events.service');

module.exports = {
  router,
  getOrganizationEvent: eventsService.getOrganizationEvent,
};
