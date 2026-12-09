const { NotFoundError } = require('../../shared/errors/AppError');
const { toCsv } = require('../../shared/utils/csv');
const eventsRepository = require('../events/events.repository');
const formBuilderRepository = require('../form-builder/formBuilder.repository');
const ticketsRepository = require('../tickets/tickets.repository');
const { computeAvailability } = require('../tickets/tickets.service');
const registrationsRepository = require('./registrations.repository');

async function ensureEventOwned(eventId, organizationId) {
  const event = await eventsRepository.findByIdAndOrg(eventId, organizationId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  return event;
}

async function getEventRegistrationStats(eventId, organizationId) {
  const event = await ensureEventOwned(eventId, organizationId);

  const [categories, overTime] = await Promise.all([
    ticketsRepository.findTicketsByEventId(eventId),
    registrationsRepository.getDailyRegistrationsTimeSeries(eventId),
  ]);

  const availability = computeAvailability(event, categories);
  const totalCapacity =
    event.max_capacity !== null && event.max_capacity !== undefined
      ? Number(event.max_capacity)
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

async function listEventParticipants(eventId, organizationId, filters) {
  await ensureEventOwned(eventId, organizationId);

  const [paginated, ticketCategories] = await Promise.all([
    registrationsRepository.findRegistrationsPaginated(eventId, filters),
    ticketsRepository.findTicketsByEventId(eventId),
  ]);

  return {
    ...paginated,
    page: filters.page,
    limit: filters.limit,
    ticketCategories,
  };
}

async function getParticipantDetails(eventId, regId, organizationId) {
  await ensureEventOwned(eventId, organizationId);

  const [registration, formFields] = await Promise.all([
    registrationsRepository.findRegistrationDetail(regId, eventId),
    formBuilderRepository.findFieldsByEventId(eventId),
  ]);

  if (!registration) {
    throw new NotFoundError('Registration not found');
  }

  return {
    registration,
    formFields,
  };
}

async function exportEventParticipantsCsv(eventId, organizationId, filters) {
  const event = await ensureEventOwned(eventId, organizationId);

  const [rows, formFields] = await Promise.all([
    registrationsRepository.findAllRegistrationsForExport(eventId, filters),
    formBuilderRepository.findFieldsByEventId(eventId),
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
    filename: `participants-${event.slug}.csv`,
    csv: toCsv(headers, csvRows),
  };
}

module.exports = {
  getEventRegistrationStats,
  listEventParticipants,
  getParticipantDetails,
  exportEventParticipantsCsv,
};
