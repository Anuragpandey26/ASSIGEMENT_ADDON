const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const { saveUploadedFile } = require('../../config/storage');
const { ConflictError, UnauthorizedError, ForbiddenError } = require('../../shared/errors/AppError');
const { slugify, makeUniqueSlug } = require('../../shared/utils/slug');
const authRepository = require('./auth.repository');

function signOrgToken(org) {
  return jwt.sign(
    {
      sub: org.id,
      type: 'org',
      email: org.email,
    },
    env.ORG_JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

function sanitizeOrg(org) {
  if (!org) return null;
  const { password_hash: _removed, ...safeOrg } = org;
  return safeOrg;
}

async function resolveUniqueOrgSlug(name) {
  const baseSlug = slugify(name);
  const existing = await authRepository.findBySlug(baseSlug);
  if (!existing) return baseSlug;
  return makeUniqueSlug(name);
}

async function registerOrganization(payload, logoFile) {
  const existing = await authRepository.findByEmail(payload.email);
  if (existing) {
    throw new ConflictError('An organization with this email already exists');
  }

  let logoUrl = null;
  if (logoFile) {
    const uploaded = await saveUploadedFile(logoFile, 'organizations');
    logoUrl = uploaded.url;
  }

  const passwordHash = await bcrypt.hash(payload.password, 10);
  const slug = await resolveUniqueOrgSlug(payload.name);

  const org = await authRepository.createOrganization({
    name: payload.name,
    slug,
    email: payload.email,
    phone: payload.phone,
    passwordHash,
    logoUrl,
    description: payload.description,
  });

  const token = signOrgToken(org);
  return { organization: sanitizeOrg(org), token };
}

async function loginOrganization({ email, password }) {
  const org = await authRepository.findByEmail(email);
  if (!org) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, org.password_hash);
  if (!isMatch) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (!org.is_active) {
    throw new ForbiddenError('Organization account is deactivated. Please contact support.');
  }

  const token = signOrgToken(org);
  return { organization: sanitizeOrg(org), token };
}

async function getOrganizationProfile(orgId) {
  const org = await authRepository.findById(orgId);
  if (!org) {
    throw new UnauthorizedError('Organization account not found');
  }
  return sanitizeOrg(org);
}

module.exports = {
  registerOrganization,
  loginOrganization,
  getOrganizationProfile,
};
