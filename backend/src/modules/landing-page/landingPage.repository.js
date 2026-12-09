const { getPrisma, normalizeEventRecord } = require('../../config/prisma');

async function getLandingPageWithEvent(eventId, organizationId) {
  const row = await getPrisma().event.findFirst({
    where: { id: eventId, organization_id: organizationId },
    include: { landing_page: true },
  });

  if (!row) return null;
  const { landing_page: lp, ...rawEvent } = row;
  const event = normalizeEventRecord(rawEvent);

  return {
    ...(lp || {}),
    event_id: event.id,
    event_title: event.title,
    event_slug: event.slug,
    event_description: event.description,
    event_category: event.category,
    event_date: event.event_date,
    end_date: event.end_date,
    start_time: event.start_time,
    end_time: event.end_time,
    mode: event.mode,
    venue_name: event.venue_name,
    venue_address: event.venue_address,
    online_meeting_url: event.online_meeting_url,
    organizer_name: event.organizer_name,
    contact_email: event.contact_email,
    contact_phone: event.contact_phone,
    event_banner_url: event.banner_url,
    event_logo_url: event.logo_url,
    gallery_urls: event.gallery_urls,
    promo_video_url: event.promo_video_url,
    event_status: event.status,
  };
}

async function upsertLandingPage(eventId, data) {
  return getPrisma().eventLandingPage.upsert({
    where: { event_id: eventId },
    create: {
      event_id: eventId,
      template_key: data.template_key,
      hero_heading: data.hero_heading,
      hero_subheading: data.hero_subheading || '',
      highlights: data.highlights || [],
      custom_banner_url: data.custom_banner_url || null,
      theme_config: data.theme_config,
      sections: data.sections,
    },
    update: {
      template_key: data.template_key,
      hero_heading: data.hero_heading,
      hero_subheading: data.hero_subheading || '',
      highlights: data.highlights || [],
      custom_banner_url: data.custom_banner_url || null,
      theme_config: data.theme_config,
      sections: data.sections,
    },
  });
}

module.exports = {
  getLandingPageWithEvent,
  upsertLandingPage,
};
