const emailService = require('../../shared/email/email.service');
const logger = require('../../shared/utils/logger');
const publicEventsRepository = require('./publicEvents.repository');

const REGISTRATION_EMAIL_QUEUE = 'email.registration_confirmation';

async function sendConfirmationEmailForRegistration(payload) {
  try {
    const result = await emailService.sendRegistrationConfirmation(payload);

    await publicEventsRepository.updateEmailStatus(
      payload.registrationId,
      result && result.skipped ? 'pending' : 'sent'
    );
  } catch (err) {
    logger.warn('Failed sending registration confirmation email', {
      registrationId: payload.registrationId,
      error: err.message,
    });
    await publicEventsRepository.updateEmailStatus(payload.registrationId, 'failed').catch(() => {});
  }
}

async function registerEmailWorker(boss) {
  if (!boss) return;
  await boss.createQueue(REGISTRATION_EMAIL_QUEUE);
  await boss.work(REGISTRATION_EMAIL_QUEUE, async (jobs) => {
    const jobList = Array.isArray(jobs) ? jobs : [jobs];
    for (const job of jobList) {
      await sendConfirmationEmailForRegistration(job.data);
    }
  });
}

module.exports = {
  REGISTRATION_EMAIL_QUEUE,
  sendConfirmationEmailForRegistration,
  registerEmailWorker,
};
