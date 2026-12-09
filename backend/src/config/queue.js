const PgBossModule = require('pg-boss');
const env = require('./env');
const logger = require('../shared/utils/logger');

const PgBoss = typeof PgBossModule === 'function' ? PgBossModule : PgBossModule.PgBoss;

let bossInstance = null;

/**
 * Starts the singleton pg-boss instance using the session-mode DIRECT_URL
 * with retention, state monitoring, and graceful shutdown defaults.
 */
async function startQueue() {
  if (bossInstance) return bossInstance;

  const boss = new PgBoss({
    connectionString: env.DIRECT_URL,
    ssl: env.DB_SSL ? { rejectUnauthorized: false } : false,
    schema: 'pgboss',
    monitorStateIntervalSeconds: 60,
    archiveCompletedAfterSeconds: 86400,
    deleteAfterDays: 7,
  });

  boss.on('error', (err) => {
    logger.error('pg-boss queue error', { error: err.message });
  });

  boss.on('monitor-states', (states) => {
    if (!states || !states.queues) return;
    for (const [queueName, counts] of Object.entries(states.queues)) {
      if (counts.failed > 0 || counts.retry > 0) {
        logger.warn('Queue health alert', {
          queue: queueName,
          active: counts.active,
          retry: counts.retry,
          failed: counts.failed,
        });
      }
    }
  });

  await boss.start();
  bossInstance = boss;
  logger.info('pg-boss background queue started');
  return bossInstance;
}

async function upsertQueue(name, options) {
  const existing = await bossInstance.getQueue(name);
  if (existing) {
    await bossInstance.updateQueue(name, options);
  } else {
    await bossInstance.createQueue(name, options);
  }
}

/**
 * Creates or updates a Dead Letter Queue (DLQ) and attaches it to the primary queue
 * with retry limits, exponential backoff, expiration, and retention policies.
 */
async function ensureQueueWithDlq(queueName, options = {}) {
  if (!bossInstance) return null;

  const dlqName = `${queueName}.dlq`;
  await upsertQueue(dlqName, {
    retentionDays: 14,
  });

  const queueOptions = {
    policy: 'standard',
    retryLimit: 4,
    retryDelay: 5,
    retryBackoff: true,
    expireInSeconds: 60,
    retentionDays: 7,
    deadLetter: dlqName,
    ...options,
  };

  await upsertQueue(queueName, queueOptions);
  return { queueName, dlqName };
}

/**
 * Enqueues a job with optional singletonKey idempotency.
 */
async function enqueueJob(queueName, data, options = {}) {
  if (!bossInstance) return null;
  return bossInstance.send(queueName, data, options);
}

function getQueue() {
  return bossInstance;
}

async function stopQueue() {
  if (bossInstance) {
    await bossInstance.stop({ graceful: true, timeout: 15000 });
    bossInstance = null;
    logger.info('pg-boss background queue stopped');
  }
}

module.exports = {
  startQueue,
  ensureQueueWithDlq,
  enqueueJob,
  getQueue,
  stopQueue,
};
