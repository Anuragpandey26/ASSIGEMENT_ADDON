const {
  getPrisma,
  normalizeEventRecord,
  toDateOnlyString,
  toTimeOnlyString,
} = require('../../config/prisma');

async function findPublicEventBySlug(slug) {
  const row = await getPrisma().event.findFirst({
    where: {
      slug,
      status: { in: ['published', 'closed'] },
      organization: { is_active: true },
    },
    include: {
      organization: { select: { name: true, logo_url: true } },
      landing_page: true,
    },
  });

  if (!row) return null;
  const { organization, landing_page: lp, ...rawEvent } = row;
  const event = normalizeEventRecord(rawEvent);

  return {
    ...event,
    organization_name: organization.name,
    organization_logo_url: organization.logo_url,
    template_key: lp?.template_key || null,
    hero_heading: lp?.hero_heading || null,
    hero_subheading: lp?.hero_subheading || null,
    highlights: lp?.highlights || [],
    custom_banner_url: lp?.custom_banner_url || null,
    theme_config: lp?.theme_config || null,
    sections: lp?.sections || [],
  };
}

async function findEventForUpdateBySlug(tx, slug) {
  const rows = await tx.$queryRaw`
    SELECT e.*, o.is_active AS org_is_active
    FROM events e
    INNER JOIN organizations o ON o.id = e.organization_id
    WHERE e.slug = ${slug}
    FOR UPDATE OF e
  `;
  return rows[0] ? normalizeEventRecord(rows[0]) : null;
}

async function findConfirmedDuplicate(tx, eventId, email) {
  return tx.registration.findFirst({
    where: {
      event_id: eventId,
      participant_email: { equals: email, mode: 'insensitive' },
      status: 'confirmed',
    },
    select: { id: true },
  });
}

async function getTotalRegisteredInTx(tx, eventId) {
  const agg = await tx.ticketCategory.aggregate({
    where: { event_id: eventId },
    _sum: { registered_count: true },
  });
  return agg._sum.registered_count || 0;
}

async function incrementTicketCount(tx, ticketId, eventId) {
  const rows = await tx.$queryRaw`
    UPDATE ticket_categories
    SET registered_count = registered_count + 1, updated_at = NOW()
    WHERE id = ${ticketId}::uuid
      AND event_id = ${eventId}::uuid
      AND is_active = TRUE
      AND registered_count < quantity
    RETURNING *
  `;
  return rows[0] || null;
}

async function insertRegistration(tx, data) {
  return tx.registration.create({
    data: {
      registration_code: data.registration_code,
      event_id: data.event_id,
      ticket_category_id: data.ticket_category_id,
      participant_name: data.participant_name,
      participant_email: data.participant_email,
      participant_phone: data.participant_phone || null,
      form_responses: data.form_responses,
      qr_token: data.qr_token,
      status: 'confirmed',
      email_status: 'pending',
    },
  });
}

async function findRegistrationConfirmation(code, qrToken) {
  const r = await getPrisma().registration.findFirst({
    where: { registration_code: code, qr_token: qrToken },
    include: {
      ticket_category: { select: { name: true } },
      event: {
        include: {
          organization: { select: { name: true } },
        },
      },
    },
  });

  if (!r) return null;

  return {
    id: r.id,
    registration_code: r.registration_code,
    participant_name: r.participant_name,
    participant_email: r.participant_email,
    participant_phone: r.participant_phone,
    form_responses: r.form_responses,
    qr_token: r.qr_token,
    status: r.status,
    email_status: r.email_status,
    created_at: r.created_at,
    ticket_category_name: r.ticket_category.name,
    event_id: r.event.id,
    event_title: r.event.title,
    event_slug: r.event.slug,
    event_date: toDateOnlyString(r.event.event_date),
    end_date: toDateOnlyString(r.event.end_date),
    start_time: toTimeOnlyString(r.event.start_time),
    end_time: toTimeOnlyString(r.event.end_time),
    mode: r.event.mode,
    venue_name: r.event.venue_name,
    venue_address: r.event.venue_address,
    online_meeting_url: r.event.online_meeting_url,
    organizer_name: r.event.organizer_name,
    contact_email: r.event.contact_email,
    organization_name: r.event.organization.name,
  };
}

async function updateEmailStatus(registrationId, emailStatus) {
  await getPrisma().registration.update({
    where: { id: registrationId },
    data: { email_status: emailStatus },
  });
}

async function createEventReport(eventId, { reporter_email, reason }) {
  return getPrisma().eventReport.create({
    data: {
      event_id: eventId,
      reporter_email: reporter_email || null,
      reason,
    },
    select: { id: true, status: true, created_at: true },
  });
}

module.exports = {
  findPublicEventBySlug,
  findEventForUpdateBySlug,
  findConfirmedDuplicate,
  getTotalRegisteredInTx,
  incrementTicketCount,
  insertRegistration,
  findRegistrationConfirmation,
  updateEmailStatus,
  createEventReport,
};
