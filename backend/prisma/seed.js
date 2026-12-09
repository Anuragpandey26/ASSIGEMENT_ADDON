const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const { getPrisma, closePrisma } = require('../src/config/prisma');
const logger = require('../src/shared/utils/logger');

async function seedAdmin() {
  const passwordHash = await bcrypt.hash(env.ADMIN_SEED_PASSWORD, 10);
  await getPrisma().admin.upsert({
    where: { email: env.ADMIN_SEED_EMAIL.toLowerCase() },
    update: {},
    create: {
      name: env.ADMIN_SEED_NAME,
      email: env.ADMIN_SEED_EMAIL.toLowerCase(),
      password_hash: passwordHash,
      role: 'super_admin',
    },
  });
  logger.info('Admin seed completed', { email: env.ADMIN_SEED_EMAIL });
}

seedAdmin()
  .then(async () => {
    await closePrisma();
    process.exit(0);
  })
  .catch(async (err) => {
    logger.error('Admin seed failed', { error: err.message });
    await closePrisma();
    process.exit(1);
  });
