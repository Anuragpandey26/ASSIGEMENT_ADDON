const { getPrisma } = require('../../config/prisma');

async function findTicketsByEventId(eventId) {
  return getPrisma().ticketCategory.findMany({
    where: { event_id: eventId },
    orderBy: [{ sort_order: 'asc' }, { created_at: 'asc' }],
  });
}

async function findTicketByIdAndEvent(ticketId, eventId) {
  return getPrisma().ticketCategory.findFirst({
    where: { id: ticketId, event_id: eventId },
  });
}

async function createTicket(eventId, data) {
  const prisma = getPrisma();
  const maxOrder = await prisma.ticketCategory.aggregate({
    where: { event_id: eventId },
    _max: { sort_order: true },
  });
  const nextOrder = (maxOrder._max.sort_order ?? -1) + 1;

  return prisma.ticketCategory.create({
    data: {
      event_id: eventId,
      name: data.name,
      description: data.description || null,
      quantity: data.quantity,
      sort_order: nextOrder,
      is_active: Boolean(data.is_active),
    },
  });
}

async function updateTicket(ticketId, eventId, data) {
  const existing = await findTicketByIdAndEvent(ticketId, eventId);
  if (!existing) return null;

  return getPrisma().ticketCategory.update({
    where: { id: ticketId },
    data: {
      name: data.name,
      description: data.description || null,
      quantity: data.quantity,
      is_active: Boolean(data.is_active),
    },
  });
}

async function deleteTicket(ticketId, eventId) {
  const res = await getPrisma().ticketCategory.deleteMany({
    where: { id: ticketId, event_id: eventId },
  });
  return res.count > 0 ? { id: ticketId } : null;
}

async function updateEventCapacitySettings(eventId, organizationId, settings) {
  const prisma = getPrisma();
  const existing = await prisma.event.findFirst({
    where: { id: eventId, organization_id: organizationId },
    select: { id: true },
  });
  if (!existing) return null;

  return prisma.event.update({
    where: { id: eventId },
    data: {
      max_capacity: settings.max_capacity,
      registration_start_at: settings.registration_start_at
        ? new Date(settings.registration_start_at)
        : null,
      registration_end_at: settings.registration_end_at
        ? new Date(settings.registration_end_at)
        : null,
    },
    select: {
      id: true,
      max_capacity: true,
      registration_start_at: true,
      registration_end_at: true,
      status: true,
    },
  });
}

async function autoCloseExpiredEvents() {
  const now = new Date();
  const expired = await getPrisma().event.findMany({
    where: {
      status: 'published',
      registration_end_at: { not: null, lte: now },
    },
    select: { id: true },
  });

  if (expired.length === 0) return [];

  await getPrisma().event.updateMany({
    where: { id: { in: expired.map((e) => e.id) } },
    data: { status: 'closed' },
  });

  return expired;
}

module.exports = {
  findTicketsByEventId,
  findTicketByIdAndEvent,
  createTicket,
  updateTicket,
  deleteTicket,
  updateEventCapacitySettings,
  autoCloseExpiredEvents,
};
