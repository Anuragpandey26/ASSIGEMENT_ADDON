const { BadRequestError, ConflictError, NotFoundError } = require('../../shared/errors/AppError');
const eventsRepository = require('../events/events.repository');
const ticketsRepository = require('./tickets.repository');

/**
 * Shared availability calculation used across Organizer Tickets view and Public Event registration.
 */
function computeAvailability(event, categories, now = new Date()) {
  const totalRegistered = categories.reduce((sum, cat) => sum + Number(cat.registered_count || 0), 0);
  const eventRemaining =
    event.max_capacity !== null && event.max_capacity !== undefined
      ? Math.max(0, Number(event.max_capacity) - totalRegistered)
      : null;

  let windowStatus = 'open';
  if (event.registration_start_at && new Date(event.registration_start_at) > now) {
    windowStatus = 'not_started';
  } else if (event.registration_end_at && new Date(event.registration_end_at) <= now) {
    windowStatus = 'ended';
  }

  const enrichedCategories = categories.map((cat) => {
    const categoryRemaining = Math.max(0, Number(cat.quantity) - Number(cat.registered_count || 0));
    const effectiveRemaining =
      eventRemaining !== null ? Math.min(categoryRemaining, eventRemaining) : categoryRemaining;

    return {
      ...cat,
      remaining_seats: effectiveRemaining,
    };
  });

  const hasAvailableSeats = enrichedCategories.some(
    (c) => c.is_active && c.remaining_seats > 0
  );

  return {
    totalRegistered,
    eventRemaining,
    windowStatus,
    hasAvailableSeats,
    categories: enrichedCategories,
  };
}

async function getTicketConfiguration(eventId, organizationId) {
  const event = await eventsRepository.findByIdAndOrg(eventId, organizationId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }

  const categories = await ticketsRepository.findTicketsByEventId(eventId);
  const availability = computeAvailability(event, categories);

  return {
    settings: {
      max_capacity: event.max_capacity,
      registration_start_at: event.registration_start_at,
      registration_end_at: event.registration_end_at,
      total_registered: availability.totalRegistered,
      event_remaining: availability.eventRemaining,
      window_status: availability.windowStatus,
    },
    categories: availability.categories,
  };
}

async function updateCapacitySettings(eventId, organizationId, settings) {
  const event = await eventsRepository.findByIdAndOrg(eventId, organizationId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }

  const categories = await ticketsRepository.findTicketsByEventId(eventId);
  const totalRegistered = categories.reduce((sum, c) => sum + Number(c.registered_count || 0), 0);

  if (settings.max_capacity !== null && settings.max_capacity < totalRegistered) {
    throw new BadRequestError(
      `Max capacity (${settings.max_capacity}) cannot be less than already registered participants (${totalRegistered})`
    );
  }

  return ticketsRepository.updateEventCapacitySettings(eventId, organizationId, settings);
}

async function createTicketCategory(eventId, organizationId, payload) {
  const event = await eventsRepository.findByIdAndOrg(eventId, organizationId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }

  try {
    return await ticketsRepository.createTicket(eventId, payload);
  } catch (err) {
    if (err && err.code === '23505') {
      throw new ConflictError(`A ticket category named "${payload.name}" already exists for this event`);
    }
    throw err;
  }
}

async function updateTicketCategory(eventId, ticketId, organizationId, payload) {
  const event = await eventsRepository.findByIdAndOrg(eventId, organizationId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }

  const existing = await ticketsRepository.findTicketByIdAndEvent(ticketId, eventId);
  if (!existing) {
    throw new NotFoundError('Ticket category not found');
  }

  if (payload.quantity < existing.registered_count) {
    throw new BadRequestError(
      `Quantity (${payload.quantity}) cannot be less than already sold count (${existing.registered_count})`
    );
  }

  try {
    return await ticketsRepository.updateTicket(ticketId, eventId, payload);
  } catch (err) {
    if (err && err.code === '23505') {
      throw new ConflictError(`A ticket category named "${payload.name}" already exists for this event`);
    }
    throw err;
  }
}

async function deleteTicketCategory(eventId, ticketId, organizationId) {
  const event = await eventsRepository.findByIdAndOrg(eventId, organizationId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }

  const existing = await ticketsRepository.findTicketByIdAndEvent(ticketId, eventId);
  if (!existing) {
    throw new NotFoundError('Ticket category not found');
  }

  if (existing.registered_count > 0) {
    throw new ConflictError(
      'Cannot delete a ticket category that already has registrations. Disable it instead.'
    );
  }

  return ticketsRepository.deleteTicket(ticketId, eventId);
}

module.exports = {
  computeAvailability,
  getTicketConfiguration,
  updateCapacitySettings,
  createTicketCategory,
  updateTicketCategory,
  deleteTicketCategory,
};
