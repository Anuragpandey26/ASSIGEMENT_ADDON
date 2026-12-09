const { withTransaction } = require('../../config/prisma');
const { saveUploadedFile } = require('../../config/storage');
const { ForbiddenError, NotFoundError } = require('../../shared/errors/AppError');
const { slugify, makeUniqueSlug } = require('../../shared/utils/slug');
const eventsRepository = require('./events.repository');

async function resolveUniqueEventSlug(title) {
  const baseSlug = slugify(title);
  const existing = await eventsRepository.findBySlug(baseSlug);
  if (!existing) return baseSlug;
  return makeUniqueSlug(title);
}

async function uploadEventFiles(files = {}) {
  let bannerUrl = null;
  let logoUrl = null;
  let galleryUrls = null;

  if (files.banner && files.banner[0]) {
    const uploaded = await saveUploadedFile(files.banner[0], 'events/banners');
    bannerUrl = uploaded.url;
  }

  if (files.logo && files.logo[0]) {
    const uploaded = await saveUploadedFile(files.logo[0], 'events/logos');
    logoUrl = uploaded.url;
  }

  if (files.gallery && files.gallery.length > 0) {
    const uploads = await Promise.all(
      files.gallery.map((file) => saveUploadedFile(file, 'events/gallery'))
    );
    galleryUrls = uploads.map((u) => u.url);
  }

  return { bannerUrl, logoUrl, galleryUrls };
}

async function listOrganizationEvents(organizationId, filters) {
  return eventsRepository.findAllByOrg(organizationId, filters);
}

async function getOrganizationEvent(eventId, organizationId) {
  const event = await eventsRepository.findByIdAndOrg(eventId, organizationId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  return event;
}

async function createEvent(organizationId, payload, files) {
  const slug = await resolveUniqueEventSlug(payload.title);
  const media = await uploadEventFiles(files);

  return withTransaction((tx) =>
    eventsRepository.createEventWithDefaults(tx, {
      ...payload,
      organization_id: organizationId,
      slug,
      banner_url: media.bannerUrl,
      logo_url: media.logoUrl,
      gallery_urls: media.galleryUrls || [],
    })
  );
}

async function updateEvent(eventId, organizationId, payload, files) {
  const existing = await getOrganizationEvent(eventId, organizationId);
  const media = await uploadEventFiles(files);

  const mergedGallery = media.galleryUrls
    ? [...(existing.gallery_urls || []), ...media.galleryUrls]
    : null;

  const updated = await eventsRepository.updateEvent(eventId, organizationId, {
    ...payload,
    banner_url: media.bannerUrl,
    logo_url: media.logoUrl,
    gallery_urls: mergedGallery,
  });

  if (!updated) {
    throw new NotFoundError('Event not found');
  }
  return updated;
}

async function updateEventStatus(eventId, organizationId, nextStatus) {
  const existing = await getOrganizationEvent(eventId, organizationId);

  if (existing.status === 'taken_down') {
    throw new ForbiddenError('This event was taken down by platform administration and cannot be modified');
  }

  const updated = await eventsRepository.updateEventStatus(eventId, organizationId, nextStatus);
  if (!updated) {
    throw new NotFoundError('Event not found');
  }
  return updated;
}

async function deleteEvent(eventId, organizationId) {
  const deleted = await eventsRepository.deleteEvent(eventId, organizationId);
  if (!deleted) {
    throw new NotFoundError('Event not found');
  }
  return deleted;
}

module.exports = {
  listOrganizationEvents,
  getOrganizationEvent,
  createEvent,
  updateEvent,
  updateEventStatus,
  deleteEvent,
};
