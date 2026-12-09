const cron = require('node-cron');
const env = require('./config/env');
const { checkConnection, closePrisma } = require('./config/prisma');
const { startQueue, stopQueue } = require('./config/queue');
const { registerEmailWorker } = require('./modules/public-events/emailWorker');
const ticketsRepository = require('./modules/tickets/tickets.repository');
const logger = require('./shared/utils/logger');
const createApp = require('./app');

async function bootstrap() {
  try {
    await checkConnection();
    logger.info('PostgreSQL (Supabase) connection verified');

    try {
      const boss = await startQueue();
      await registerEmailWorker(boss);
    } catch (queueErr) {
      logger.warn('pg-boss failed to start; continuing without async queue', {
        error: queueErr.message,
      });
    }

    const app = createApp();
    const cronTask = cron.schedule('* * * * *', async () => {
      try {
        const closed = await ticketsRepository.autoCloseExpiredEvents();
        if (closed.length > 0) {
          logger.info('Auto-closed expired registration events', {
            count: closed.length,
          });
        }
      } catch (cronErr) {
        logger.error('Failed auto-closing expired events', { error: cronErr.message });
      }
    });

    const server = app.listen(env.PORT, () => {
      logger.info(`Backend server listening on port ${env.PORT}`, {
        env: env.NODE_ENV,
      });
    });

    async function shutdown(signal) {
      logger.info(`Received ${signal}; shutting down gracefully`);
      cronTask.stop();
      server.close(async () => {
        await stopQueue().catch(() => {});
        await closePrisma().catch(() => {});
        process.exit(0);
      });
    }

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    logger.error('Failed to start server', { error: err.message });
    process.exit(1);
  }
}

bootstrap();
