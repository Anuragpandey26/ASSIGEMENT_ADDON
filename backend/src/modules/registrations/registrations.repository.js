const { getPrisma } = require('../../config/prisma');

function buildPrismaWhere(eventId, { q, ticketCategoryId, from, to }) {
  const where = {
    event_id: eventId,
    status: 'confirmed',
  };

  if (q) {
    where.OR = [
      { participant_name: { contains: q, mode: 'insensitive' } },
      { participant_email: { contains: q, mode: 'insensitive' } },
      { participant_phone: { contains: q, mode: 'insensitive' } },
      { registration_code: { contains: q, mode: 'insensitive' } },
    ];
  }

  if (ticketCategoryId) {
    where.ticket_category_id = ticketCategoryId;
  }

  if (from || to) {
    where.created_at = {};
    if (from) where.created_at.gte = new Date(`${from}T00:00:00.000Z`);
    if (to) {
      const toEnd = new Date(`${to}T00:00:00.000Z`);
      toEnd.setUTCDate(toEnd.getUTCDate() + 1);
      where.created_at.lt = toEnd;
    }
  }

  return where;
}

async function getDailyRegistrationsTimeSeries(eventId) {
  const rows = await getPrisma().$queryRaw`
    SELECT
      TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS date,
      COUNT(*)::int AS count
    FROM registrations
    WHERE event_id = ${eventId}::uuid AND status = 'confirmed'
    GROUP BY 1
    ORDER BY 1 ASC
  `;
  return rows;
}

async function findRegistrationsPaginated(eventId, filters) {
  const prisma = getPrisma();
  const where = buildPrismaWhere(eventId, filters);
  const skip = (filters.page - 1) * filters.limit;

  const [total, rows] = await Promise.all([
    prisma.registration.count({ where }),
    prisma.registration.findMany({
      where,
      select: {
        id: true,
        registration_code: true,
        ticket_category_id: true,
        participant_name: true,
        participant_email: true,
        participant_phone: true,
        status: true,
        email_status: true,
        created_at: true,
        ticket_category: { select: { name: true } },
      },
      orderBy: { created_at: 'desc' },
      take: filters.limit,
      skip,
    }),
  ]);

  return {
    total,
    items: rows.map((r) => ({
      id: r.id,
      registration_code: r.registration_code,
      ticket_category_id: r.ticket_category_id,
      ticket_category_name: r.ticket_category.name,
      participant_name: r.participant_name,
      participant_email: r.participant_email,
      participant_phone: r.participant_phone,
      status: r.status,
      email_status: r.email_status,
      created_at: r.created_at,
    })),
  };
}

async function findAllRegistrationsForExport(eventId, filters) {
  const where = buildPrismaWhere(eventId, filters);
  const rows = await getPrisma().registration.findMany({
    where,
    select: {
      registration_code: true,
      participant_name: true,
      participant_email: true,
      participant_phone: true,
      form_responses: true,
      status: true,
      created_at: true,
      ticket_category: { select: { name: true } },
    },
    orderBy: { created_at: 'desc' },
  });

  return rows.map((r) => ({
    registration_code: r.registration_code,
    ticket_category_name: r.ticket_category.name,
    participant_name: r.participant_name,
    participant_email: r.participant_email,
    participant_phone: r.participant_phone,
    form_responses: r.form_responses,
    status: r.status,
    created_at: r.created_at,
  }));
}

async function findRegistrationDetail(regId, eventId) {
  const r = await getPrisma().registration.findFirst({
    where: { id: regId, event_id: eventId },
    include: {
      ticket_category: { select: { name: true } },
    },
  });

  if (!r) return null;
  const { ticket_category, ...rest } = r;
  return {
    ...rest,
    ticket_category_name: ticket_category.name,
  };
}

module.exports = {
  getDailyRegistrationsTimeSeries,
  findRegistrationsPaginated,
  findAllRegistrationsForExport,
  findRegistrationDetail,
};
