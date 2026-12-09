const router = require('./formBuilder.routes');
const formBuilderRepository = require('./formBuilder.repository');
const { buildDynamicRegistrationSchema } = require('./formBuilder.factory');

module.exports = {
  router,
  getFieldsForEvent: formBuilderRepository.findFieldsByEventId,
  buildDynamicRegistrationSchema,
};
