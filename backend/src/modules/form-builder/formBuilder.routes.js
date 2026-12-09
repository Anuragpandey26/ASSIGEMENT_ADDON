const express = require('express');
const { requireOrgAuth } = require('../../shared/middlewares/auth.middleware');
const { requireEventOwnership } = require('../../shared/middlewares/eventOwnership.middleware');
const validate = require('../../shared/middlewares/validate.middleware');
const { eventIdParamSchema, replaceFormFieldsSchema } = require('./formBuilder.schemas');
const formBuilderController = require('./formBuilder.controller');

const router = express.Router({ mergeParams: true });

router.use(requireOrgAuth, validate({ params: eventIdParamSchema }), requireEventOwnership);

router.get('/', formBuilderController.listFields);
router.put('/', validate({ body: replaceFormFieldsSchema }), formBuilderController.replaceFields);

module.exports = router;
