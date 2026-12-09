const env = require('../../config/env');
const asyncHandler = require('../../shared/utils/asyncHandler');
const authService = require('./auth.service');

const COOKIE_NAME = 'org_token';

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

const register = asyncHandler(async (req, res) => {
  const { organization, token } = await authService.registerOrganization(req.body, req.file);
  res.cookie(COOKIE_NAME, token, getCookieOptions());
  res.status(201).json({
    success: true,
    data: { organization },
  });
});

const login = asyncHandler(async (req, res) => {
  const { organization, token } = await authService.loginOrganization(req.body);
  res.cookie(COOKIE_NAME, token, getCookieOptions());
  res.json({
    success: true,
    data: { organization },
  });
});

const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
  res.json({
    success: true,
    data: { message: 'Logged out successfully' },
  });
});

const me = asyncHandler(async (req, res) => {
  const organization = await authService.getOrganizationProfile(req.org.id);
  res.json({
    success: true,
    data: { organization },
  });
});

module.exports = {
  register,
  login,
  logout,
  me,
};
