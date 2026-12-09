const { ensureQueueWithDlq, enqueueJob, getQueue } = require('../../config/queue');
const { DOMAIN_EVENTS, onDomainEvent } = require('../../shared/events/domainEventBus');
const emailService = require('../../shared/email/email.service');
const logger = require('../../shared/utils/logger');
const publicEventsRepository = require('./publicEvents.repository');

const REGISTRATION_EMAIL_QUEUE = 'email.registration_confirmation';
const REGISTRATION_EMAIL_DLQ = `${REGISTRATION_EMAIL_QUEUE}.dlq`;

/**
 * Enqueues a confirmation email job idempotently per registrationId.
 * Falls back to non-blocking direct send if the pg-boss queue is unavailable.
 */
async function enqueueConfirmationEmail(payload) {
  const boss = getQueue();
  if (!boss) {
    sendConfirmationEmailDirect(payload).catch(() => {});
    return { queued: false };
  }

  try {
    const jobId = await enqueueJob(REGISTRATION_EMAIL_QUEUE, payload, {
      singletonKey: `reg-email:${payload.registrationId}`,
    });
    return { queued: true, jobId };
  } catch (err) {
    logger.warn('Failed to enqueue email job; falling back to direct send', {
      registrationId: payload.registrationId,
      error: err.message,
    });
    sendConfirmationEmailDirect(payload).catch(() => {});
    return { queued: false };
  }
}

/**
 * Direct fallback path used only when pg-boss is not running.
 */
async function sendConfirmationEmailDirect(payload) {
  try {
    const result = await emailService.sendRegistrationConfirmation(payload);
    await publicEventsRepository.updateEmailStatus(
      payload.registrationId,
      result && result.skipped ? 'pending' : 'sent'
    );
  } catch (err) {
    logger.warn('Direct confirmation email send failed', {
      registrationId: payload.registrationId,
      error: err.message,
    });
    await publicEventsRepository.updateEmailStatus(payload.registrationId, 'failed').catch(() => {});
  }
}

/**
 * Processes a single queued email job with poison-pill protection,
 * permanent-vs-transient error classification, and pg-boss retry/DLQ support.
 */
async function processEmailJob(job) {
  const payload = job && job.data ? job.data : {};

  // Poison-pill guard: malformed payloads must not loop forever
  if (!payload.registrationId || !payload.participantEmail) {
    logger.error('Poison-pill email job missing required fields; routing to DLQ', {
      jobId: job?.id,
    });
    await enqueueJob(REGISTRATION_EMAIL_DLQ, {
      originalJobId: job?.id,
      reason: 'MALFORMED_PAYLOAD',
      payload,
    }).catch(() => {});
    return;
  }

  try {
    const result = await emailService.sendRegistrationConfirmation(payload);
    await publicEventsRepository.updateEmailStatus(
      payload.registrationId,
      result && result.skipped ? 'pending' : 'sent'
    );
  } catch (err) {
    const retryCount = job?.retryCount ?? 0;
    const retryLimit = job?.retryLimit ?? 0;
    const isFinalAttempt = retryCount >= retryLimit;

    if (err.isPermanent) {
      logger.warn('Permanent email delivery error (skipping retries)', {
        jobId: job?.id,
        registrationId: payload.registrationId,
        statusCode: err.statusCode,
        error: err.message,
      });
      await publicEventsRepository.updateEmailStatus(payload.registrationId, 'failed').catch(() => {});
      await enqueueJob(REGISTRATION_EMAIL_DLQ, {
        originalJobId: job?.id,
        reason: err.message,
        statusCode: err.statusCode,
        payload,
      }).catch(() => {});
      return;
    }

    logger.warn('Transient email delivery error; scheduling retry', {
      jobId: job?.id,
      registrationId: payload.registrationId,
      attempt: retryCount + 1,
      maxAttempts: retryLimit + 1,
      error: err.message,
    });

    if (isFinalAttempt) {
      await publicEventsRepository.updateEmailStatus(payload.registrationId, 'failed').catch(() => {});
    }

    // Rethrow so pg-boss applies exponential backoff retry and routes to DLQ on exhaustion
    throw err;
  }
}

async function handleDeadLetterJob(job) {
  const payload = job?.data?.payload || job?.data || {};
  logger.error('Dead-lettered registration email job requires attention', {
    dlqJobId: job?.id,
    registrationId: payload.registrationId,
    participantEmail: payload.participantEmail,
    reason: job?.data?.reason || 'RETRY_EXHAUSTED',
  });

  if (payload.registrationId) {
    await publicEventsRepository
      .updateEmailStatus(payload.registrationId, 'failed')
      .catch(() => {});
  }
}

async function registerEmailWorker(boss) {
  if (!boss) return;

  await ensureQueueWithDlq(REGISTRATION_EMAIL_QUEUE, {
    retryLimit: 4,
    retryDelay: 5,
    retryBackoff: true,
    expireInSeconds: 60,
  });

  await boss.work(
    REGISTRATION_EMAIL_QUEUE,
    { batchSize: 5, includeMetadata: true, pollingIntervalSeconds: 2 },
    async (jobs) => {
      const jobList = Array.isArray(jobs) ? jobs : [jobs];
      for (const job of jobList) {
        await processEmailJob(job);
      }
    }
  );

  await boss.work(
    REGISTRATION_EMAIL_DLQ,
    { batchSize: 5, includeMetadata: true, pollingIntervalSeconds: 10 },
    async (jobs) => {
      const jobList = Array.isArray(jobs) ? jobs : [jobs];
      for (const job of jobList) {
        await handleDeadLetterJob(job);
      }
    }
  );

  logger.info('Registered email worker with DLQ and exponential backoff', {
    queue: REGISTRATION_EMAIL_QUEUE,
    dlq: REGISTRATION_EMAIL_DLQ,
  });
}

function registerEmailDomainListeners() {
  onDomainEvent(DOMAIN_EVENTS.REGISTRATION_CONFIRMED, enqueueConfirmationEmail);
}

module.exports = {
  REGISTRATION_EMAIL_QUEUE,
  REGISTRATION_EMAIL_DLQ,
  enqueueConfirmationEmail,
  sendConfirmationEmailDirect,
  processEmailJob,
  registerEmailWorker,
  registerEmailDomainListeners,
};
