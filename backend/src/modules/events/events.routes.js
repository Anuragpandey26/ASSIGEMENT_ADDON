const express = require('express');
const { createUploadMiddleware } = require('../../config/storage');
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
const uploadMedia = createUploadMiddleware({ allowDocuments: false, maxSizeMb: 5 });

const mediaFields = uploadMedia.fields([
  { name: 'banner', maxCount: 1 },
  { name: 'logo', maxCount: 1 },
  { name: 'gallery', maxCount: 5 },
]);

router.use(requireOrgAuth);

router.get('/', validate({ query: listEventsQuerySchema }), eventsController.list);

router.post('/', mediaFields, validate({ body: createEventSchema }), eventsController.create);

router.get('/:eventId', validate({ params: eventIdParamSchema }), eventsController.getById);

router.patch(
  '/:eventId',
  validate({ params: eventIdParamSchema }),
  mediaFields,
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
