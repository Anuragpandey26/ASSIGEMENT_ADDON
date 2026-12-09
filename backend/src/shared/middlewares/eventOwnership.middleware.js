const asyncHandler = require('../utils/asyncHandler');
const { getOrganizationEvent } = require('../../modules/events');

/**
 * Ensures the authenticated organization owns :eventId and attaches req.ownedEvent.
 */
const requireEventOwnership = asyncHandler(async (req, _res, next) => {
  req.ownedEvent = await getOrganizationEvent(req.params.eventId, req.org.id);
  next();
});

module.exports = {
  requireEventOwnership,
};
