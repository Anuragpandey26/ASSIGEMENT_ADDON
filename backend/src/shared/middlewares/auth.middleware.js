const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const { getPrisma } = require('../../config/prisma');
const { UnauthorizedError, ForbiddenError } = require('../errors/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Extracts and verifies the organization JWT from httpOnly cookie or Bearer header,
 * and enforces active organization status via Prisma.
 */
const requireOrgAuth = asyncHandler(async (req, _res, next) => {
  let token = req.cookies && req.cookies.org_token;

  if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.slice(7).trim();
  }

  if (!token) {
    throw new UnauthorizedError('Organization authentication required');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.ORG_JWT_SECRET);
  } catch {
    throw new UnauthorizedError('Invalid or expired session');
  }

  if (!payload || payload.type !== 'org' || !payload.sub) {
    throw new UnauthorizedError('Invalid authentication token');
  }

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
