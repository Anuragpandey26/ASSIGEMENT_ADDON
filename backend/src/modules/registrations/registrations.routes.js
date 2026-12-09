const express = require('express');
const { requireOrgAuth } = require('../../shared/middlewares/auth.middleware');
const { requireEventOwnership } = require('../../shared/middlewares/eventOwnership.middleware');
const validate = require('../../shared/middlewares/validate.middleware');
const {
  eventIdParamSchema,
  registrationParamSchema,
  listRegistrationsQuerySchema,
} = require('./registrations.schemas');
const registrationsController = require('./registrations.controller');

const router = express.Router({ mergeParams: true });

router.use(requireOrgAuth, validate({ params: eventIdParamSchema }), requireEventOwnership);

router.get('/stats', registrationsController.getStats);

router.get(
  '/export',
  validate({ query: listRegistrationsQuerySchema }),
  registrationsController.exportCsv
);

router.get(
  '/',
  validate({ query: listRegistrationsQuerySchema }),
  registrationsController.listParticipants
);

router.get(
  '/:regId',
  validate({ params: registrationParamSchema }),
  registrationsController.getParticipant
);

module.exports = router;
