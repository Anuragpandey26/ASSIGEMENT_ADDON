const cron = require('node-cron');
const env = require('./config/env');
const { checkConnection, closePrisma } = require('./config/prisma');
const { startQueue, stopQueue } = require('./config/queue');
const { registerEmailWorker, registerEmailDomainListeners } = require('./modules/public-events');
const { autoCloseExpiredEvents } = require('./modules/tickets');
const logger = require('./shared/utils/logger');
const createApp = require('./app');

async function bootstrap() {
  try {
    await checkConnection();
    logger.info('PostgreSQL (Supabase) connection verified');

    registerEmailDomainListeners();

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
        const closed = await autoCloseExpiredEvents();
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

    let isShuttingDown = false;

    async function shutdown(signal, exitCode = 0) {
      if (isShuttingDown) return;
      isShuttingDown = true;

      logger.info(`Received ${signal}; shutting down gracefully`);
      cronTask.stop();

      const forceExitTimer = setTimeout(() => {
        logger.error('Graceful shutdown timed out; forcing exit');
        process.exit(1);
      }, 15000);
      forceExitTimer.unref();

      if (typeof server.closeIdleConnections === 'function') {
        server.closeIdleConnections();
      }

      server.close(async () => {
        await stopQueue().catch(() => {});
        await closePrisma().catch(() => {});
        clearTimeout(forceExitTimer);
        process.exit(exitCode);
      });
    }

    process.on('SIGINT', () => shutdown('SIGINT', 0));
    process.on('SIGTERM', () => shutdown('SIGTERM', 0));
    process.on('unhandledRejection', (reason) => {
      logger.error('Unhandled promise rejection', {
        error: reason instanceof Error ? reason.message : String(reason),
      });
    });
    process.on('uncaughtException', (err) => {
      logger.error('Uncaught exception', { error: err.message, stack: err.stack });
      shutdown('uncaughtException', 1);
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err.message });
    process.exit(1);
  }
}

bootstrap();
