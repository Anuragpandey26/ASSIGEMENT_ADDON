const express = require('express');
const rateLimit = require('express-rate-limit');
const { requireAdminAuth } = require('../../shared/middlewares/adminAuth.middleware');
const validate = require('../../shared/middlewares/validate.middleware');
const {
  adminLoginSchema,
  orgIdParamSchema,
  eventIdParamSchema,
  toggleOrgStatusSchema,
  moderateEventSchema,
  adminListQuerySchema,
} = require('./admin.schemas');
const adminController = require('./admin.controller');

const router = express.Router();

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many admin login attempts. Try again later.',
    },
  },
});

router.post('/auth/login', adminLoginLimiter, validate({ body: adminLoginSchema }), adminController.login);
router.post('/auth/logout', adminController.logout);
router.get('/auth/me', requireAdminAuth, adminController.me);

router.use(requireAdminAuth);

router.get('/stats', adminController.stats);
router.get(
  '/organizations',
  validate({ query: adminListQuerySchema }),
  adminController.listOrganizations
);
router.patch(
  '/organizations/:orgId/status',
  validate({ params: orgIdParamSchema, body: toggleOrgStatusSchema }),
  adminController.updateOrganizationStatus
);
router.get('/events', validate({ query: adminListQuerySchema }), adminController.listEvents);
router.patch(
  '/events/:eventId/takedown',
  validate({ params: eventIdParamSchema, body: moderateEventSchema }),
  adminController.moderateEvent
);

module.exports = router;
