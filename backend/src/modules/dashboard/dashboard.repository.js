const { getPrisma, normalizeEventRecord } = require('../../config/prisma');

async function getMetrics(organizationId) {
  const prisma = getPrisma();

  const [totalEvents, activeEvents, totalRegistrations] = await Promise.all([
    prisma.event.count({ where: { organization_id: organizationId } }),
    prisma.event.count({ where: { organization_id: organizationId, status: 'published' } }),
    prisma.registration.count({
      where: {
        status: 'confirmed',
        event: { organization_id: organizationId },
      },
    }),
  ]);

  return {
    totalEvents,
    activeEvents,
    totalRegistrations,
  };
}

async function getUpcomingAndPastEvents(organizationId, limit = 10) {
  const rows = await getPrisma().event.findMany({
    where: { organization_id: organizationId },
    include: {
      _count: {
        select: {
          registrations: { where: { status: 'confirmed' } },
        },
      },
    },
    orderBy: [{ event_date: 'asc' }, { start_time: 'asc' }],
  });

  const todayStr = new Date().toISOString().slice(0, 10);
  const upcomingEvents = [];
  const pastEvents = [];

  for (const row of rows) {
    const normalized = normalizeEventRecord(row);
    const { _count, ...eventFields } = normalized;
    const item = {
      ...eventFields,
      registration_count: _count.registrations,
    };
    const effectiveEnd = item.end_date || item.event_date;
    if (effectiveEnd >= todayStr) {
      if (upcomingEvents.length < limit) upcomingEvents.push(item);
    } else {
      pastEvents.push(item);
    }
  }

  pastEvents.reverse();

  return {
    upcomingEvents,
    pastEvents: pastEvents.slice(0, limit),
  };
}

async function getRecentRegistrations(organizationId, limit = 8) {
  const rows = await getPrisma().registration.findMany({
    where: {
      event: { organization_id: organizationId },
    },
    include: {
      event: { select: { id: true, title: true, slug: true } },
      ticket_category: { select: { name: true } },
    },
    orderBy: { created_at: 'desc' },
    take: limit,
  });

  return rows.map((r) => ({
    id: r.id,
    registration_code: r.registration_code,
    participant_name: r.participant_name,
    participant_email: r.participant_email,
    status: r.status,
    created_at: r.created_at,
    event_id: r.event.id,
    event_title: r.event.title,
    event_slug: r.event.slug,
    ticket_category_name: r.ticket_category.name,
  }));
}

module.exports = {
  getMetrics,
  getUpcomingAndPastEvents,
  getRecentRegistrations,
};
