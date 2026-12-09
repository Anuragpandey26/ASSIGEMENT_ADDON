const env = require('../../config/env');
const { getPrisma } = require('../../config/prisma');
const { UnauthorizedError, ForbiddenError } = require('../errors/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { extractRequestToken, verifyTypedJwt } = require('../utils/jwtCookie');

/**
 * Extracts and verifies the organization JWT from httpOnly cookie or Bearer header,
 * and enforces active organization status via Prisma.
 */
const requireOrgAuth = asyncHandler(async (req, _res, next) => {
  const token = extractRequestToken(req, 'org_token');
  if (!token) {
    throw new UnauthorizedError('Organization authentication required');
  }

  const payload = verifyTypedJwt(token, env.ORG_JWT_SECRET, 'org');

  const org = await getPrisma().organization.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      slug: true,
      email: true,
      phone: true,
      logo_url: true,
      description: true,
      is_active: true,
      created_at: true,
    },
  });

  if (!org) {
    throw new UnauthorizedError('Organization account no longer exists');
  }

  if (!org.is_active) {
    throw new ForbiddenError('Organization account is deactivated. Please contact support.');
  }

  req.org = org;
  next();
});

module.exports = {
  requireOrgAuth,
};
