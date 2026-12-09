const express = require('express');
const rateLimit = require('express-rate-limit');
const { createUploadMiddleware } = require('../../config/storage');
const validate = require('../../shared/middlewares/validate.middleware');
const { requireOrgAuth } = require('../../shared/middlewares/auth.middleware');
const { registerSchema, loginSchema } = require('./auth.schemas');
const authController = require('./auth.controller');

const router = express.Router();
const uploadLogo = createUploadMiddleware({ allowDocuments: false, maxSizeMb: 5 });

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many authentication attempts. Please try again later.',
    },
  },
});

router.post(
  '/register',
  authLimiter,
  uploadLogo.single('logo'),
  validate({ body: registerSchema }),
  authController.register
);

router.post(
  '/login',
  authLimiter,
  validate({ body: loginSchema }),
  authController.login
);

router.post('/logout', authController.logout);
router.get('/me', requireOrgAuth, authController.me);

module.exports = router;
