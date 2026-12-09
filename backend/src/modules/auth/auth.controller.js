const asyncHandler = require('../../shared/utils/asyncHandler');
const { setAuthCookie, clearAuthCookie } = require('../../shared/utils/jwtCookie');
const authService = require('./auth.service');

const COOKIE_NAME = 'org_token';

const register = asyncHandler(async (req, res) => {
  const { organization, token } = await authService.registerOrganization(req.body, req.file);
  setAuthCookie(res, COOKIE_NAME, token);
  res.status(201).json({
    success: true,
    data: { organization },
  });
});

const login = asyncHandler(async (req, res) => {
  const { organization, token } = await authService.loginOrganization(req.body);
  setAuthCookie(res, COOKIE_NAME, token);
  res.json({
    success: true,
    data: { organization },
  });
});

const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res, COOKIE_NAME);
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
