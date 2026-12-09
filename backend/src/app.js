const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const { checkConnection } = require('./config/prisma');
const { LOCAL_UPLOAD_DIR } = require('./config/storage');
const logger = require('./shared/utils/logger');
const asyncHandler = require('./shared/utils/asyncHandler');
const { notFoundHandler, errorHandler } = require('./shared/errors/errorHandler');

const authModule = require('./modules/auth');
const dashboardModule = require('./modules/dashboard');
const eventsModule = require('./modules/events');
const landingPageModule = require('./modules/landing-page');
const formBuilderModule = require('./modules/form-builder');
const ticketsModule = require('./modules/tickets');
const publicEventsModule = require('./modules/public-events');
const registrationsModule = require('./modules/registrations');
const adminModule = require('./modules/admin');

function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: env.FRONTEND_URL,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Basic structured request logger
  app.use((req, res, next) => {
    const startedAt = Date.now();
    res.on('finish', () => {
      if (req.originalUrl === '/api/v1/health') return;
      logger.info('HTTP request', {
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Date.now() - startedAt,
      });
    });
    next();
  });

  // Serve local uploads when using local storage strategy
  logger.ensureDir(LOCAL_UPLOAD_DIR);
  app.use('/uploads', express.static(LOCAL_UPLOAD_DIR));

  // API v1 router
  const apiRouter = express.Router();

  apiRouter.get(
    '/health',
    asyncHandler(async (_req, res) => {
      const dbStatus = await checkConnection();
      res.json({
        success: true,
        data: {
          status: 'ok',
          database: 'connected',
          serverTime: dbStatus.now,
        },
      });
    })
  );

  apiRouter.use('/auth', authModule.router);
  apiRouter.use('/dashboard', dashboardModule.router);
  apiRouter.use('/events', eventsModule.router);
  apiRouter.use('/events/:eventId/landing-page', landingPageModule.router);
  apiRouter.use('/events/:eventId/form-fields', formBuilderModule.router);
  apiRouter.use('/events/:eventId/tickets', ticketsModule.router);
  apiRouter.use('/events/:eventId/registrations', registrationsModule.router);
  apiRouter.use('/public', publicEventsModule.router);
  apiRouter.use('/admin', adminModule.router);

  app.use('/api/v1', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
