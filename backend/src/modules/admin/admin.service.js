const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const { withTransaction } = require('../../config/prisma');
const { NotFoundError, UnauthorizedError } = require('../../shared/errors/AppError');
const adminRepository = require('./admin.repository');

function signAdminToken(admin) {
  return jwt.sign(
    {
      sub: admin.id,
      type: 'admin',
      role: admin.role,
    },
    env.ADMIN_JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

async function loginAdmin({ email, password }) {
  const admin = await adminRepository.findAdminByEmail(email);
  if (!admin) {
    throw new UnauthorizedError('Invalid admin credentials');
  }

  const isMatch = await bcrypt.compare(password, admin.password_hash);
  if (!isMatch) {
    throw new UnauthorizedError('Invalid admin credentials');
  }

  const token = signAdminToken(admin);
  const { password_hash: _removed, ...safeAdmin } = admin;
  return { admin: safeAdmin, token };
}

async function getAdminProfile(adminId) {
  const admin = await adminRepository.findAdminById(adminId);
  if (!admin) throw new UnauthorizedError('Admin account not found');
  return admin;
}

async function getPlatformStats() {
  return adminRepository.getPlatformStats();
}

async function listOrganizations(filters) {
  return adminRepository.findAllOrganizations(filters);
}

async function setOrganizationStatus(orgId, isActive) {
  const updated = await adminRepository.updateOrganizationStatus(orgId, isActive);
  if (!updated) throw new NotFoundError('Organization not found');
  return updated;
}

async function listEvents(filters) {
  return adminRepository.findAllEvents(filters);
}

async function moderateEvent(eventId, payload) {
  const updated = await withTransaction((tx) =>
    adminRepository.moderateEvent(tx, eventId, payload)
  );
  if (!updated) throw new NotFoundError('Event not found');
  return updated;
}

module.exports = {
  loginAdmin,
  getAdminProfile,
  getPlatformStats,
  listOrganizations,
  setOrganizationStatus,
  listEvents,
  moderateEvent,
};
