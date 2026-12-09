const env = require('../../config/env');
const { withTransaction } = require('../../config/prisma');
const { getQueue } = require('../../config/queue');
const { saveUploadedFile } = require('../../config/storage');
const {
  BadRequestError,
  ConflictError,
  NotFoundError,
} = require('../../shared/errors/AppError');
const {
  generateQrDataUrl,
  generateQrToken,
  generateRegistrationCode,
} = require('../../shared/utils/qr');
const { buildTicketPassHtml } = require('../../shared/tickets/ticketPass.template');
const formBuilderRepository = require('../form-builder/formBuilder.repository');
const { buildDynamicRegistrationSchema } = require('../form-builder/formBuilder.factory');
const ticketsRepository = require('../tickets/tickets.repository');
const { computeAvailability } = require('../tickets/tickets.service');
const publicEventsRepository = require('./publicEvents.repository');
const {
  REGISTRATION_EMAIL_QUEUE,
  sendConfirmationEmailForRegistration,
} = require('./emailWorker');

async function getPublicEventDetails(slug) {
  const row = await publicEventsRepository.findPublicEventBySlug(slug);
  if (!row) {
    throw new NotFoundError('Event not found or not published');
  }

  const [fields, categories] = await Promise.all([
    formBuilderRepository.findFieldsByEventId(row.id),
    ticketsRepository.findTicketsByEventId(row.id),
  ]);

  const availability = computeAvailability(row, categories);

  return {
    event: {
      id: row.id,
      title: row.title,
      slug: row.slug,
      description: row.description,
      category: row.category,
      event_date: row.event_date,
      end_date: row.end_date,
      start_time: row.start_time,
      end_time: row.end_time,
      mode: row.mode,
      venue_name: row.venue_name,
      venue_address: row.venue_address,
      organizer_name: row.organizer_name,
      contact_email: row.contact_email,
      contact_phone: row.contact_phone,
      banner_url: row.banner_url,
      logo_url: row.logo_url,
      gallery_urls: row.gallery_urls || [],
      promo_video_url: row.promo_video_url,
      status: row.status,
      max_capacity: row.max_capacity,
      registration_start_at: row.registration_start_at,
      registration_end_at: row.registration_end_at,
      organization_name: row.organization_name,
      organization_logo_url: row.organization_logo_url,
    },
    landingPage: {
      template_key: row.template_key || 'modern-classic',
      hero_heading: row.hero_heading || row.title,
      hero_subheading: row.hero_subheading || '',
      highlights: row.highlights || [],
      custom_banner_url: row.custom_banner_url || null,
      theme_config: row.theme_config,
      sections: row.sections || [],
    },
    formFields: fields,
    tickets: availability.categories.filter((c) => c.is_active),
    registrationMeta: {
      totalRegistered: availability.totalRegistered,
      eventRemaining: availability.eventRemaining,
      windowStatus: availability.windowStatus,
      hasAvailableSeats: availability.hasAvailableSeats,
      isAcceptingRegistrations:
        row.status === 'published' &&
        availability.windowStatus === 'open' &&
        availability.hasAvailableSeats,
    },
  };
}

function parseSubmittedResponses(rawResponses) {
  if (!rawResponses) return {};
  if (typeof rawResponses === 'object') return { ...rawResponses };
  if (typeof rawResponses === 'string') {
    try {
      const parsed = JSON.parse(rawResponses);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {
      throw new BadRequestError('Invalid form_responses JSON payload');
    }
  }
  throw new BadRequestError('Invalid form_responses payload');
}

function extractParticipantIdentity(fields, validatedResponses) {
  const emailField =
    fields.find((f) => f.field_type === 'email' && validatedResponses[f.field_key]) ||
    fields.find((f) => f.field_key === 'email');
  const participantEmail = String(
    (emailField && validatedResponses[emailField.field_key]) || ''
  ).trim();

  if (!participantEmail) {
    throw new BadRequestError('Participant email is required');
  }

  const nameField =
    fields.find((f) => f.field_key === 'full_name') ||
    fields.find((f) => f.field_type === 'short_text' && validatedResponses[f.field_key]);
  const participantName = String(
    (nameField && validatedResponses[nameField.field_key]) || participantEmail.split('@')[0]
  ).trim();

  const phoneField = fields.find((f) => f.field_type === 'phone' && validatedResponses[f.field_key]);
  const participantPhone = phoneField ? String(validatedResponses[phoneField.field_key]).trim() : null;

  return {
    participantName,
    participantEmail,
    participantPhone,
  };
}

async function registerParticipant(slug, body, files = []) {
  const ticketCategoryId = body.ticket_category_id;
  if (!ticketCategoryId || !/^[0-9a-f-]{36}$/i.test(ticketCategoryId)) {
    throw new BadRequestError('Please select a valid ticket category');
  }

  const submittedResponses = parseSubmittedResponses(body.form_responses);

  if (Array.isArray(files) && files.length > 0) {
    for (const file of files) {
      const fieldKey = file.fieldname.replace(/^file_/, '');
      const uploaded = await saveUploadedFile(file, 'registrations');
      submittedResponses[fieldKey] = uploaded.url;
    }
  }

  const txResult = await withTransaction(async (tx) => {
    const event = await publicEventsRepository.findEventForUpdateBySlug(tx, slug);
    if (!event || !event.org_is_active || !['published', 'closed'].includes(event.status)) {
      throw new NotFoundError('Event not found');
    }

    if (event.status !== 'published') {
      throw new ConflictError('Registrations are closed for this event');
    }

    const now = new Date();
    if (event.registration_start_at && new Date(event.registration_start_at) > now) {
      throw new BadRequestError('Registration has not opened yet');
    }
    if (event.registration_end_at && new Date(event.registration_end_at) <= now) {
      throw new ConflictError('Registration deadline has passed');
    }

    const fields = await tx.eventFormField.findMany({
      where: { event_id: event.id },
      select: {
        id: true,
        field_key: true,
        label: true,
        field_type: true,
        placeholder: true,
        is_required: true,
        options: true,
        validation_rules: true,
      },
      orderBy: [{ sort_order: 'asc' }, { created_at: 'asc' }],
    });

    const dynamicSchema = buildDynamicRegistrationSchema(fields);
    const validatedResponses = dynamicSchema.parse(submittedResponses);

    const identity = extractParticipantIdentity(fields, validatedResponses);

    const duplicate = await publicEventsRepository.findConfirmedDuplicate(
      tx,
      event.id,
      identity.participantEmail
    );
    if (duplicate) {
      throw new ConflictError('This email is already registered for this event');
    }

    if (event.max_capacity !== null && event.max_capacity !== undefined) {
      const currentTotal = await publicEventsRepository.getTotalRegisteredInTx(tx, event.id);
      if (currentTotal >= Number(event.max_capacity)) {
        throw new ConflictError('This event has reached maximum capacity');
      }
    }

    const ticket = await publicEventsRepository.incrementTicketCount(
      tx,
      ticketCategoryId,
      event.id
    );
    if (!ticket) {
      throw new ConflictError('Selected ticket category is sold out or unavailable');
    }

    const registrationCode = generateRegistrationCode();
    const qrToken = generateQrToken();

    const registration = await publicEventsRepository.insertRegistration(tx, {
      registration_code: registrationCode,
      event_id: event.id,
      ticket_category_id: ticket.id,
      participant_name: identity.participantName,
      participant_email: identity.participantEmail,
      participant_phone: identity.participantPhone,
      form_responses: validatedResponses,
      qr_token: qrToken,
    });

    return { registration, event, ticket };
  });

  const confirmationUrl = `${env.FRONTEND_URL}/registration/${txResult.registration.registration_code}?token=${txResult.registration.qr_token}`;
  const emailPayload = {
    registrationId: txResult.registration.id,
    registrationCode: txResult.registration.registration_code,
    qrToken: txResult.registration.qr_token,
    participantName: txResult.registration.participant_name,
    participantEmail: txResult.registration.participant_email,
    eventTitle: txResult.event.title,
    eventDate: txResult.event.event_date,
    startTime: txResult.event.start_time,
    mode: txResult.event.mode,
    venueName: txResult.event.venue_name,
    ticketCategoryName: txResult.ticket.name,
    confirmationUrl,
  };

  const boss = getQueue();
  if (boss) {
    await boss.send(REGISTRATION_EMAIL_QUEUE, emailPayload).catch(() => {
      sendConfirmationEmailForRegistration(emailPayload);
    });
  } else if (env.NODE_ENV !== 'test') {
    sendConfirmationEmailForRegistration(emailPayload);
  }

  return {
    registration: {
      id: txResult.registration.id,
      registration_code: txResult.registration.registration_code,
      qr_token: txResult.registration.qr_token,
      participant_name: txResult.registration.participant_name,
      participant_email: txResult.registration.participant_email,
      ticket_category_name: txResult.ticket.name,
      status: txResult.registration.status,
      created_at: txResult.registration.created_at,
    },
  };
}

async function getConfirmationDetails(code, token) {
  const confirmation = await publicEventsRepository.findRegistrationConfirmation(code, token);
  if (!confirmation) {
    throw new NotFoundError('Registration ticket not found');
  }

  const qrDataUrl = await generateQrDataUrl(
    JSON.stringify({ code: confirmation.registration_code, token: confirmation.qr_token })
  );

  return {
    confirmation,
    qrDataUrl,
  };
}

async function getTicketPassHtml(code, token, { autoprint } = {}) {
  const { confirmation, qrDataUrl } = await getConfirmationDetails(code, token);
  const html = buildTicketPassHtml({
    ...confirmation,
    qrDataUrl,
    autoPrint: autoprint === '1',
  });
  return {
    filename: `ticket-${confirmation.registration_code}.html`,
    html,
  };
}

async function reportPublicEvent(slug, payload) {
  const event = await publicEventsRepository.findPublicEventBySlug(slug);
  if (!event) {
    throw new NotFoundError('Event not found');
  }

  return publicEventsRepository.createEventReport(event.id, payload);
}

module.exports = {
  getPublicEventDetails,
  registerParticipant,
  getConfirmationDetails,
  getTicketPassHtml,
  reportPublicEvent,
};
