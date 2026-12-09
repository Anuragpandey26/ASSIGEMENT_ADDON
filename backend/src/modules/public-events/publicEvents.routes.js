const express = require('express');
const rateLimit = require('express-rate-limit');
const { createUploadMiddleware } = require('../../config/storage');
const validate = require('../../shared/middlewares/validate.middleware');
const {
  slugParamSchema,
  regCodeParamSchema,
  confirmationQuerySchema,
  ticketHtmlQuerySchema,
  reportEventSchema,
} = require('./publicEvents.schemas');
const publicEventsController = require('./publicEvents.controller');

const router = express.Router();
const uploadAttachments = createUploadMiddleware({ allowDocuments: true, maxSizeMb: 5 });

const publicActionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please wait a few minutes before trying again.',
    },
  },
});

router.get(
  '/events/:slug',
  validate({ params: slugParamSchema }),
  publicEventsController.getEventBySlug
);

router.post(
  '/events/:slug/register',
  publicActionLimiter,
  validate({ params: slugParamSchema }),
  uploadAttachments.any(),
  publicEventsController.register
);

router.post(
  '/events/:slug/report',
  publicActionLimiter,
  validate({ params: slugParamSchema, body: reportEventSchema }),
  publicEventsController.reportEvent
);

router.get(
  '/registrations/:code',
  validate({ params: regCodeParamSchema, query: confirmationQuerySchema }),
  publicEventsController.getConfirmation
);

router.get(
  '/registrations/:code/ticket',
  validate({ params: regCodeParamSchema, query: ticketHtmlQuerySchema }),
  publicEventsController.getTicketHtml
);

module.exports = router;
