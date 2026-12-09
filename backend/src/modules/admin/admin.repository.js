const { getPrisma, toDateOnlyString } = require('../../config/prisma');

async function findAdminByEmail(email) {
  return getPrisma().admin.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
  });
}

async function findAdminById(id) {
  return getPrisma().admin.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, created_at: true },
  });
}

async function getPlatformStats() {
  const prisma = getPrisma();

  const [
    total_organizations,
    active_organizations,
    total_events,
    published_events,
    taken_down_events,
    total_registrations,
    open_reports,
  ] = await Promise.all([
    prisma.organization.count(),
    prisma.organization.count({ where: { is_active: true } }),
    prisma.event.count(),
    prisma.event.count({ where: { status: 'published' } }),
    prisma.event.count({ where: { status: 'taken_down' } }),
    prisma.registration.count({ where: { status: 'confirmed' } }),
    prisma.eventReport.count({ where: { status: 'open' } }),
  ]);

  return {
    total_organizations,
    active_organizations,
    total_events,
    published_events,
    taken_down_events,
    total_registrations,
    open_reports,
  };
}

async function findAllOrganizations({ search = '', status = 'all' } = {}) {
  const where = {
    ...(status === 'active' ? { is_active: true } : status === 'inactive' ? { is_active: false } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const rows = await getPrisma().organization.findMany({
    where,
    select: {
      id: true,
      name: true,
      slug: true,
      email: true,
      phone: true,
      logo_url: true,
      is_active: true,
      created_at: true,
      events: {
        select: {
          id: true,
          _count: {
            select: { registrations: { where: { status: 'confirmed' } } },
          },
        },
      },
    },
    orderBy: { created_at: 'desc' },
  });

  return rows.map(({ events, ...org }) => ({
    ...org,
    event_count: events.length,
    registration_count: events.reduce((sum, ev) => sum + ev._count.registrations, 0),
  }));
}

async function updateOrganizationStatus(orgId, isActive) {
  const existing = await getPrisma().organization.findUnique({
    where: { id: orgId },
    select: { id: true },
  });
  if (!existing) return null;

  return getPrisma().organization.update({
    where: { id: orgId },
    data: { is_active: isActive },
    select: {
      id: true,
      name: true,
      slug: true,
      email: true,
      phone: true,
      is_active: true,
      created_at: true,
    },
  });
}

async function findAllEvents({ search = '', status = 'all', category = 'all', mode = 'all' } = {}) {
  const where = {
    ...(status && status !== 'all' ? { status } : {}),
    ...(category && category !== 'all'
      ? { category: { equals: category, mode: 'insensitive' } }
      : {}),
    ...(mode && mode !== 'all' ? { mode } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { organization: { name: { contains: search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const rows = await getPrisma().event.findMany({
    where,
    select: {
      id: true,
      title: true,
      slug: true,
      category: true,
      event_date: true,
      mode: true,
      status: true,
      takedown_reason: true,
      created_at: true,
      organization: {
        select: { id: true, name: true, is_active: true },
      },
      _count: {
        select: {
          registrations: { where: { status: 'confirmed' } },
          reports: { where: { status: 'open' } },
        },
      },
    },
    orderBy: { created_at: 'desc' },
  });

  return rows
    .map((ev) => ({
      id: ev.id,
      title: ev.title,
      slug: ev.slug,
      category: ev.category,
      event_date: toDateOnlyString(ev.event_date),
      mode: ev.mode,
      status: ev.status,
      takedown_reason: ev.takedown_reason,
      created_at: ev.created_at,
      organization_id: ev.organization.id,
      organization_name: ev.organization.name,
      organization_active: ev.organization.is_active,
      registration_count: ev._count.registrations,
      open_reports_count: ev._count.reports,
    }))
    .sort((a, b) => b.open_reports_count - a.open_reports_count);
}

async function moderateEvent(tx, eventId, { action, reason }) {
  const existing = await tx.event.findUnique({
    where: { id: eventId },
    select: { id: true },
  });
  if (!existing) return null;

  const nextStatus = action === 'takedown' ? 'taken_down' : 'draft';
  const nextReason = action === 'takedown' ? reason : null;
  const reportStatus = action === 'takedown' ? 'reviewed' : 'dismissed';

  const updated = await tx.event.update({
    where: { id: eventId },
    data: { status: nextStatus, takedown_reason: nextReason },
    select: { id: true, title: true, slug: true, status: true, takedown_reason: true },
  });

  await tx.eventReport.updateMany({
    where: { event_id: eventId, status: 'open' },
    data: { status: reportStatus },
  });

  return updated;
}

module.exports = {
  findAdminByEmail,
  findAdminById,
  getPlatformStats,
  findAllOrganizations,
  updateOrganizationStatus,
  findAllEvents,
  moderateEvent,
};
