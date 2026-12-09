const { withTransaction } = require('../../config/prisma');
const formBuilderRepository = require('./formBuilder.repository');

async function getFormFields(eventId) {
  return formBuilderRepository.findFieldsByEventId(eventId);
}

async function saveFormFields(eventId, fields) {
  return withTransaction((tx) =>
    formBuilderRepository.replaceFieldsForEvent(tx, eventId, fields)
  );
}

module.exports = {
  getFormFields,
  saveFormFields,
};
