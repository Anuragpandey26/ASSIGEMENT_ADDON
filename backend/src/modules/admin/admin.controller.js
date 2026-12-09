const env = require('../../config/env');
const asyncHandler = require('../../shared/utils/asyncHandler');
const adminService = require('./admin.service');

const ADMIN_COOKIE = 'admin_token';

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

const login = asyncHandler(async (req, res) => {
  const { admin, token } = await adminService.loginAdmin(req.body);
  res.cookie(ADMIN_COOKIE, token, getCookieOptions());
  res.json({
    success: true,
    data: { admin },
  });
});

const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(ADMIN_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
  res.json({
    success: true,
    data: { message: 'Admin logged out' },
  });
});

const me = asyncHandler(async (req, res) => {
  const admin = await adminService.getAdminProfile(req.admin.id);
  res.json({
    success: true,
    data: { admin },
  });
});

const stats = asyncHandler(async (_req, res) => {
  const platformStats = await adminService.getPlatformStats();
  res.json({
    success: true,
    data: { stats: platformStats },
  });
});

const listOrganizations = asyncHandler(async (req, res) => {
  const organizations = await adminService.listOrganizations(req.query);
  res.json({
    success: true,
    data: { organizations },
  });
});

const updateOrganizationStatus = asyncHandler(async (req, res) => {
  const organization = await adminService.setOrganizationStatus(
    req.params.orgId,
    req.body.is_active
  );
  res.json({
    success: true,
    data: { organization },
  });
});

const listEvents = asyncHandler(async (req, res) => {
  const events = await adminService.listEvents(req.query);
  res.json({
    success: true,
    data: { events },
  });
});

const moderateEvent = asyncHandler(async (req, res) => {
  const event = await adminService.moderateEvent(req.params.eventId, req.body);
  res.json({
    success: true,
    data: { event },
  });
});

module.exports = {
  login,
  logout,
  me,
  stats,
  listOrganizations,
  updateOrganizationStatus,
  listEvents,
  moderateEvent,
};
