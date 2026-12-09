const { getPrisma } = require('../../config/prisma');

const SAFE_ORG_SELECT = {
  id: true,
  name: true,
  slug: true,
  email: true,
  phone: true,
  logo_url: true,
  description: true,
  is_active: true,
  created_at: true,
  updated_at: true,
};

async function findByEmail(email) {
  return getPrisma().organization.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
  });
}

async function findBySlug(slug) {
  return getPrisma().organization.findUnique({
    where: { slug },
    select: { id: true },
  });
}

async function findById(id) {
  return getPrisma().organization.findUnique({
    where: { id },
    select: SAFE_ORG_SELECT,
  });
}

async function createOrganization({ name, slug, email, phone, passwordHash, logoUrl, description }) {
  return getPrisma().organization.create({
    data: {
      name,
      slug,
      email: email.toLowerCase(),
      phone,
      password_hash: passwordHash,
      logo_url: logoUrl || null,
      description: description || null,
    },
    select: SAFE_ORG_SELECT,
  });
}

module.exports = {
  findByEmail,
  findBySlug,
  findById,
  createOrganization,
};
