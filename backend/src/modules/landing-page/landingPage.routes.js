const express = require('express');
const { uploadSingleImage } = require('../../shared/middlewares/upload.middleware');
const { requireOrgAuth } = require('../../shared/middlewares/auth.middleware');
const validate = require('../../shared/middlewares/validate.middleware');
const { eventIdParamSchema, updateLandingPageSchema } = require('./landingPage.schemas');
const landingPageController = require('./landingPage.controller');

const router = express.Router({ mergeParams: true });

router.use(requireOrgAuth);

router.get('/', validate({ params: eventIdParamSchema }), landingPageController.getConfig);

router.put(
  '/',
  validate({ params: eventIdParamSchema, body: updateLandingPageSchema }),
  landingPageController.updateConfig
);

router.post(
  '/upload',
  validate({ params: eventIdParamSchema }),
  uploadSingleImage('image'),
  landingPageController.uploadAsset
);

module.exports = router;
