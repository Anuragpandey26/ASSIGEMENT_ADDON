const PgBossModule = require('pg-boss');
const env = require('./env');
const logger = require('../shared/utils/logger');

const PgBoss = typeof PgBossModule === 'function' ? PgBossModule : PgBossModule.PgBoss;

let bossInstance = null;

/**
 * Starts the singleton pg-boss instance using the session-mode DIRECT_URL.
 */
async function startQueue() {
  if (bossInstance) return bossInstance;

  const boss = new PgBoss({
    connectionString: env.DIRECT_URL,
    ssl: env.DB_SSL ? { rejectUnauthorized: false } : false,
    schema: 'pgboss',
  });

  boss.on('error', (err) => {
    logger.error('pg-boss queue error', { error: err.message });
  });

  await boss.start();
  bossInstance = boss;
  logger.info('pg-boss background queue started');
  return bossInstance;
}

function getQueue() {
  return bossInstance;
}

async function stopQueue() {
  if (bossInstance) {
    await bossInstance.stop({ graceful: true });
    bossInstance = null;
    logger.info('pg-boss background queue stopped');
  }
}

module.exports = {
  startQueue,
  getQueue,
  stopQueue,
};
