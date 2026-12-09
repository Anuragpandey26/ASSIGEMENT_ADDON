const express = require('express');
const { createUploadMiddleware } = require('../../config/storage');
const { requireOrgAuth } = require('../../shared/middlewares/auth.middleware');
const validate = require('../../shared/middlewares/validate.middleware');
const { eventIdParamSchema, updateLandingPageSchema } = require('./landingPage.schemas');
const landingPageController = require('./landingPage.controller');

const router = express.Router({ mergeParams: true });
const uploadImage = createUploadMiddleware({ allowDocuments: false, maxSizeMb: 5 });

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
  uploadImage.single('image'),
  landingPageController.uploadAsset
);

module.exports = router;
