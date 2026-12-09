const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const { UnauthorizedError } = require('../errors/AppError');

function getAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

function setAuthCookie(res, cookieName, token) {
  res.cookie(cookieName, token, getAuthCookieOptions());
}

function clearAuthCookie(res, cookieName) {
  res.clearCookie(cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
}

function extractRequestToken(req, cookieName) {
  if (req.cookies && req.cookies[cookieName]) {
    return req.cookies[cookieName];
  }
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    return req.headers.authorization.slice(7).trim();
  }
  return null;
}

function verifyTypedJwt(token, secret, expectedType, invalidMessage = 'Invalid or expired session') {
  let payload;
  try {
    payload = jwt.verify(token, secret);
  } catch {
    throw new UnauthorizedError(invalidMessage);
  }

  if (!payload || payload.type !== expectedType || !payload.sub) {
    throw new UnauthorizedError('Invalid authentication token');
  }

  return payload;
}

module.exports = {
  setAuthCookie,
  clearAuthCookie,
  extractRequestToken,
  verifyTypedJwt,
};
