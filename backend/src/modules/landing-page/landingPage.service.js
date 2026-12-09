const { saveUploadedFile } = require('../../config/storage');
const { NotFoundError } = require('../../shared/errors/AppError');
const eventsRepository = require('../events/events.repository');
const landingPageRepository = require('./landingPage.repository');

const TEMPLATES_METADATA = [
  {
    key: 'modern-classic',
    name: 'Modern Classic',
    description: 'Clean hero banner with balanced cards and structured sidebar registration.',
    defaultTheme: {
      primaryColor: '#2563eb',
      accentColor: '#f59e0b',
      backgroundColor: '#ffffff',
      fontFamily: 'Inter',
    },
  },
  {
    key: 'bold-hero',
    name: 'Bold Summit',
    description: 'Full-bleed gradient hero header with high-contrast accent badges and wide sections.',
    defaultTheme: {
      primaryColor: '#4f46e5',
      accentColor: '#ec4899',
      backgroundColor: '#f8fafc',
      fontFamily: 'Space Grotesk',
    },
  },
  {
    key: 'minimal-editorial',
    name: 'Minimal Editorial',
    description: 'Refined typographic layout ideal for workshops, seminars, and curated meetups.',
    defaultTheme: {
      primaryColor: '#0f172a',
      accentColor: '#10b981',
      backgroundColor: '#ffffff',
      fontFamily: 'Playfair Display',
    },
  },
];

async function getLandingPageConfig(eventId, organizationId) {
  const row = await landingPageRepository.getLandingPageWithEvent(eventId, organizationId);
  if (!row) {
    throw new NotFoundError('Event not found');
  }

  return {
    landingPage: {
      event_id: eventId,
      template_key: row.template_key || 'modern-classic',
      hero_heading: row.hero_heading || row.event_title,
      hero_subheading: row.hero_subheading || '',
      highlights: row.highlights || [],
      custom_banner_url: row.custom_banner_url || null,
      theme_config: row.theme_config || TEMPLATES_METADATA[0].defaultTheme,
      sections: row.sections || [],
      updated_at: row.updated_at,
    },
    templates: TEMPLATES_METADATA,
  };
}

async function saveLandingPageConfig(eventId, organizationId, payload) {
  const event = await eventsRepository.findByIdAndOrg(eventId, organizationId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }

  const normalizedSections = payload.sections.map((section, idx) => ({
    ...section,
    order: idx,
  }));

  const saved = await landingPageRepository.upsertLandingPage(eventId, {
    ...payload,
    sections: normalizedSections,
  });

  return saved;
}

async function uploadBuilderAsset(eventId, organizationId, file) {
  const event = await eventsRepository.findByIdAndOrg(eventId, organizationId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }

  return saveUploadedFile(file, 'landing-pages');
}

module.exports = {
  TEMPLATES_METADATA,
  getLandingPageConfig,
  saveLandingPageConfig,
  uploadBuilderAsset,
};
