const express = require('express');
const { uploadEventMedia } = require('../../shared/middlewares/upload.middleware');
const { requireOrgAuth } = require('../../shared/middlewares/auth.middleware');
const validate = require('../../shared/middlewares/validate.middleware');
const {
  eventIdParamSchema,
  listEventsQuerySchema,
  createEventSchema,
  updateEventSchema,
  updateStatusSchema,
} = require('./events.schemas');
const eventsController = require('./events.controller');

const router = express.Router();

router.use(requireOrgAuth);

router.get('/', validate({ query: listEventsQuerySchema }), eventsController.list);

router.post('/', uploadEventMedia, validate({ body: createEventSchema }), eventsController.create);

router.get('/:eventId', validate({ params: eventIdParamSchema }), eventsController.getById);

router.patch(
  '/:eventId',
  validate({ params: eventIdParamSchema }),
  uploadEventMedia,
  validate({ body: updateEventSchema }),
  eventsController.update
);

router.patch(
  '/:eventId/status',
  validate({ params: eventIdParamSchema, body: updateStatusSchema }),
  eventsController.updateStatus
);

router.delete('/:eventId', validate({ params: eventIdParamSchema }), eventsController.remove);

module.exports = router;
