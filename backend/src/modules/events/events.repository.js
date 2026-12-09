const {
  getPrisma,
  normalizeEventRecord,
  parseDateOnly,
  parseTimeOnly,
} = require('../../config/prisma');

function buildDefaultSections(data) {
  return [
    {
      id: 'sec-about',
      type: 'about',
      title: 'About the Event',
      isVisible: true,
      order: 0,
      content: {
        body: data.description,
      },
    },
    {
      id: 'sec-schedule',
      type: 'schedule',
      title: 'Event Schedule',
      isVisible: true,
      order: 1,
      content: {
        items: [
          {
            time: `${data.start_time} - ${data.end_time}`,
            title: 'Main Session',
            speaker: data.organizer_name,
            description: 'Doors open and main event session.',
          },
        ],
      },
    },
    {
      id: 'sec-venue',
      type: 'venue',
      title: 'Venue & Access Details',
      isVisible: true,
      order: 2,
      content: {
        venueName: data.venue_name || '',
        address: data.venue_address || '',
        instructions: data.mode === 'online' ? 'Join link will be shared upon registration.' : '',
      },
    },
    {
      id: 'sec-contact',
      type: 'contact',
      title: 'Contact Information',
      isVisible: true,
      order: 3,
      content: {
        organizerName: data.organizer_name,
        email: data.contact_email,
        phone: data.contact_phone || '',
      },
    },
  ];
}

async function findAllByOrg(
  organizationId,
  { status = 'all', category = 'all', mode = 'all', search = '' } = {}
) {
  const where = {
    organization_id: organizationId,
    ...(status && status !== 'all' ? { status } : {}),
    ...(category && category !== 'all'
      ? { category: { equals: category, mode: 'insensitive' } }
      : {}),
    ...(mode && mode !== 'all' ? { mode } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { category: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const rows = await getPrisma().event.findMany({
    where,
    include: {
      _count: {
        select: { registrations: { where: { status: 'confirmed' } } },
      },
      ticket_categories: {
        select: { quantity: true },
      },
    },
    orderBy: { created_at: 'desc' },
  });

  return rows.map((row) => {
    const { _count, ticket_categories, ...event } = row;
    const normalized = normalizeEventRecord(event);
    return {
      ...normalized,
      registration_count: _count.registrations,
      ticket_capacity: ticket_categories.reduce((sum, t) => sum + Number(t.quantity || 0), 0),
    };
  });
}

async function findByIdAndOrg(eventId, organizationId) {
  const row = await getPrisma().event.findFirst({
    where: { id: eventId, organization_id: organizationId },
    include: {
      _count: {
        select: { registrations: { where: { status: 'confirmed' } } },
      },
    },
  });

  if (!row) return null;
  const { _count, ...event } = row;
  return {
    ...normalizeEventRecord(event),
    registration_count: _count.registrations,
  };
}

async function findBySlug(slug) {
  return getPrisma().event.findUnique({
    where: { slug },
    select: { id: true },
  });
}

async function createEventWithDefaults(tx, data) {
  const created = await tx.event.create({
    data: {
      organization_id: data.organization_id,
      title: data.title,
      slug: data.slug,
      description: data.description,
      category: data.category,
      event_date: parseDateOnly(data.event_date),
      end_date: parseDateOnly(data.end_date),
      start_time: parseTimeOnly(data.start_time),
      end_time: parseTimeOnly(data.end_time),
      mode: data.mode,
      venue_name: data.venue_name || null,
      venue_address: data.venue_address || null,
      online_meeting_url: data.online_meeting_url || null,
      organizer_name: data.organizer_name,
      contact_email: data.contact_email,
      contact_phone: data.contact_phone || null,
      banner_url: data.banner_url || null,
      logo_url: data.logo_url || null,
      gallery_urls: data.gallery_urls || [],
      promo_video_url: data.promo_video_url || null,
    },
  });

  const normalized = normalizeEventRecord(created);

  await tx.eventLandingPage.create({
    data: {
      event_id: normalized.id,
      template_key: 'modern-classic',
      hero_heading: normalized.title,
      hero_subheading: normalized.description.slice(0, 180),
      highlights: [normalized.category, normalized.mode.toUpperCase()],
      custom_banner_url: normalized.banner_url,
      sections: buildDefaultSections(normalized),
    },
  });

  await tx.eventFormField.createMany({
    data: [
      {
        event_id: normalized.id,
        field_key: 'full_name',
        label: 'Full Name',
        field_type: 'short_text',
        placeholder: 'Enter your full name',
        is_required: true,
        sort_order: 0,
      },
      {
        event_id: normalized.id,
        field_key: 'email',
        label: 'Email Address',
        field_type: 'email',
        placeholder: 'you@example.com',
        is_required: true,
        sort_order: 1,
      },
      {
        event_id: normalized.id,
        field_key: 'phone',
        label: 'Phone Number',
        field_type: 'phone',
        placeholder: '+91 98765 43210',
        is_required: true,
        sort_order: 2,
      },
    ],
  });

  return normalized;
}

async function updateEvent(eventId, organizationId, data) {
  const prisma = getPrisma();
  const existing = await prisma.event.findFirst({
    where: { id: eventId, organization_id: organizationId },
    select: { id: true },
  });
  if (!existing) return null;

  const updated = await prisma.event.update({
    where: { id: eventId },
    data: {
      title: data.title,
      description: data.description,
      category: data.category,
      event_date: parseDateOnly(data.event_date),
      end_date: parseDateOnly(data.end_date),
      start_time: parseTimeOnly(data.start_time),
      end_time: parseTimeOnly(data.end_time),
      mode: data.mode,
      venue_name: data.venue_name || null,
      venue_address: data.venue_address || null,
      online_meeting_url: data.online_meeting_url || null,
      organizer_name: data.organizer_name,
      contact_email: data.contact_email,
      contact_phone: data.contact_phone || null,
      ...(data.banner_url ? { banner_url: data.banner_url } : {}),
      ...(data.logo_url ? { logo_url: data.logo_url } : {}),
      ...(data.gallery_urls ? { gallery_urls: data.gallery_urls } : {}),
      promo_video_url: data.promo_video_url || null,
    },
  });

  return normalizeEventRecord(updated);
}

async function updateEventStatus(eventId, organizationId, status) {
  const prisma = getPrisma();
  const existing = await prisma.event.findFirst({
    where: { id: eventId, organization_id: organizationId },
    select: { id: true },
  });
  if (!existing) return null;

  const updated = await prisma.event.update({
    where: { id: eventId },
    data: { status },
  });
  return normalizeEventRecord(updated);
}

async function deleteEvent(eventId, organizationId) {
  const res = await getPrisma().event.deleteMany({
    where: { id: eventId, organization_id: organizationId },
  });
  return res.count > 0 ? { id: eventId } : null;
}

module.exports = {
  findAllByOrg,
  findByIdAndOrg,
  findBySlug,
  createEventWithDefaults,
  updateEvent,
  updateEventStatus,
  deleteEvent,
};
