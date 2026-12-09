const { withTransaction } = require('../../config/prisma');
const { NotFoundError } = require('../../shared/errors/AppError');
const eventsRepository = require('../events/events.repository');
const formBuilderRepository = require('./formBuilder.repository');

async function getFormFields(eventId, organizationId) {
  const event = await eventsRepository.findByIdAndOrg(eventId, organizationId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  return formBuilderRepository.findFieldsByEventId(eventId);
}

async function saveFormFields(eventId, organizationId, fields) {
  const event = await eventsRepository.findByIdAndOrg(eventId, organizationId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }

  return withTransaction((tx) =>
    formBuilderRepository.replaceFieldsForEvent(tx, eventId, fields)
  );
}

module.exports = {
  getFormFields,
  saveFormFields,
};
