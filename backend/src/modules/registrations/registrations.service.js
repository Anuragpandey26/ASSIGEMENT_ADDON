const { NotFoundError } = require('../../shared/errors/AppError');
const { toCsv } = require('../../shared/utils/csv');
const { getFieldsForEvent } = require('../form-builder');
const { getTicketsForEvent, computeAvailability } = require('../tickets');
const registrationsRepository = require('./registrations.repository');

async function getEventRegistrationStats(ownedEvent) {
  const [categories, overTime] = await Promise.all([
    getTicketsForEvent(ownedEvent.id),
    registrationsRepository.getDailyRegistrationsTimeSeries(ownedEvent.id),
  ]);

  const availability = computeAvailability(ownedEvent, categories);
  const totalCapacity =
    ownedEvent.max_capacity !== null && ownedEvent.max_capacity !== undefined
      ? Number(ownedEvent.max_capacity)
      : categories.reduce((sum, c) => sum + Number(c.quantity || 0), 0);

  const remainingSeats = Math.max(0, totalCapacity - availability.totalRegistered);

  return {
    summary: {
      totalRegistrations: availability.totalRegistered,
      totalCapacity,
      remainingSeats,
      windowStatus: availability.windowStatus,
    },
    byCategory: availability.categories,
    overTime,
  };
}

async function listEventParticipants(eventId, filters) {
  const [paginated, ticketCategories] = await Promise.all([
    registrationsRepository.findRegistrationsPaginated(eventId, filters),
    getTicketsForEvent(eventId),
  ]);

  return {
    ...paginated,
    page: filters.page,
    limit: filters.limit,
    ticketCategories,
  };
}

async function getParticipantDetails(eventId, regId) {
  const [registration, formFields] = await Promise.all([
    registrationsRepository.findRegistrationDetail(regId, eventId),
    getFieldsForEvent(eventId),
  ]);

  if (!registration) {
    throw new NotFoundError('Registration not found');
  }

  return {
    registration,
    formFields,
  };
}

async function exportEventParticipantsCsv(ownedEvent, filters) {
  const [rows, formFields] = await Promise.all([
    registrationsRepository.findAllRegistrationsForExport(ownedEvent.id, filters),
    getFieldsForEvent(ownedEvent.id),
  ]);

  const customFieldKeys = formFields.map((f) => f.field_key);
  const customFieldLabels = formFields.map((f) => f.label);

  const headers = [
    'Registration ID',
    'Participant Name',
    'Email',
    'Phone',
    'Ticket Category',
    'Status',
    'Registered At (UTC)',
    ...customFieldLabels,
  ];

  const csvRows = rows.map((row) => {
    const responses = row.form_responses || {};
    return [
      row.registration_code,
      row.participant_name,
      row.participant_email,
      row.participant_phone || '',
      row.ticket_category_name,
      row.status,
      new Date(row.created_at).toISOString(),
      ...customFieldKeys.map((key) => responses[key] ?? ''),
    ];
  });

  return {
    filename: `participants-${ownedEvent.slug}.csv`,
    csv: toCsv(headers, csvRows),
  };
}

module.exports = {
  getEventRegistrationStats,
  listEventParticipants,
  getParticipantDetails,
  exportEventParticipantsCsv,
};
