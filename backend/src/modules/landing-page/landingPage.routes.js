const express = require('express');
const { uploadSingleImage } = require('../../shared/middlewares/upload.middleware');
const { requireOrgAuth } = require('../../shared/middlewares/auth.middleware');
const { requireEventOwnership } = require('../../shared/middlewares/eventOwnership.middleware');
const validate = require('../../shared/middlewares/validate.middleware');
const { eventIdParamSchema, updateLandingPageSchema } = require('./landingPage.schemas');
const landingPageController = require('./landingPage.controller');

const router = express.Router({ mergeParams: true });

router.use(requireOrgAuth, validate({ params: eventIdParamSchema }), requireEventOwnership);

router.get('/', landingPageController.getConfig);
router.put('/', validate({ body: updateLandingPageSchema }), landingPageController.updateConfig);
router.post('/upload', uploadSingleImage('image'), landingPageController.uploadAsset);

module.exports = router;
