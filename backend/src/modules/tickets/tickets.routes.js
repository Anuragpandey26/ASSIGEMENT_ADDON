const express = require('express');
const { requireOrgAuth } = require('../../shared/middlewares/auth.middleware');
const { requireEventOwnership } = require('../../shared/middlewares/eventOwnership.middleware');
const validate = require('../../shared/middlewares/validate.middleware');
const {
  eventIdParamSchema,
  ticketParamSchema,
  createTicketSchema,
  updateTicketSchema,
  updateTicketSettingsSchema,
} = require('./tickets.schemas');
const ticketsController = require('./tickets.controller');

const router = express.Router({ mergeParams: true });

router.use(requireOrgAuth, validate({ params: eventIdParamSchema }), requireEventOwnership);

router.get('/', ticketsController.getTickets);

router.put(
  '/settings',
  validate({ body: updateTicketSettingsSchema }),
  ticketsController.updateSettings
);

router.post('/', validate({ body: createTicketSchema }), ticketsController.createCategory);

router.patch(
  '/:ticketId',
  validate({ params: ticketParamSchema, body: updateTicketSchema }),
  ticketsController.updateCategory
);

router.delete(
  '/:ticketId',
  validate({ params: ticketParamSchema }),
  ticketsController.deleteCategory
);

module.exports = router;
