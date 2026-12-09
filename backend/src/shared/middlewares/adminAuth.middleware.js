const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const { getPrisma } = require('../../config/prisma');
const { UnauthorizedError } = require('../errors/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Verifies platform admin JWT (isolated secret and cookie from organization auth).
 */
const requireAdminAuth = asyncHandler(async (req, _res, next) => {
  let token = req.cookies && req.cookies.admin_token;

  if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.slice(7).trim();
  }

  if (!token) {
    throw new UnauthorizedError('Admin authentication required');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.ADMIN_JWT_SECRET);
  } catch {
    throw new UnauthorizedError('Invalid or expired admin session');
  }

  if (!payload || payload.type !== 'admin' || !payload.sub) {
    throw new UnauthorizedError('Invalid admin token');
  }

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
