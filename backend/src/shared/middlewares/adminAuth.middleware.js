const env = require('../../config/env');
const { getPrisma } = require('../../config/prisma');
const { UnauthorizedError } = require('../errors/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { extractRequestToken, verifyTypedJwt } = require('../utils/jwtCookie');

/**
 * Verifies platform admin JWT (isolated secret and cookie from organization auth).
 */
const requireAdminAuth = asyncHandler(async (req, _res, next) => {
  const token = extractRequestToken(req, 'admin_token');
  if (!token) {
    throw new UnauthorizedError('Admin authentication required');
  }

  const payload = verifyTypedJwt(
    token,
    env.ADMIN_JWT_SECRET,
    'admin',
    'Invalid or expired admin session'
  );

  const admin = await getPrisma().admin.findUnique({
    where: { id: payload.sub },
    select: { id: true, name: true, email: true, role: true, created_at: true },
  });

  if (!admin) {
    throw new UnauthorizedError('Admin account not found');
  }

  req.admin = admin;
  next();
});

module.exports = {
  requireAdminAuth,
};
