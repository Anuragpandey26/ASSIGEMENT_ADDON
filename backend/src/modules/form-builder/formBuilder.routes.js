const express = require('express');
const { requireOrgAuth } = require('../../shared/middlewares/auth.middleware');
const validate = require('../../shared/middlewares/validate.middleware');
const { eventIdParamSchema, replaceFormFieldsSchema } = require('./formBuilder.schemas');
const formBuilderController = require('./formBuilder.controller');

const router = express.Router({ mergeParams: true });

router.use(requireOrgAuth);

router.get('/', validate({ params: eventIdParamSchema }), formBuilderController.listFields);

router.put(
  '/',
  validate({ params: eventIdParamSchema, body: replaceFormFieldsSchema }),
  formBuilderController.replaceFields
);

module.exports = router;
