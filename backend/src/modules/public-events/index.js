const router = require('./publicEvents.routes');
const emailWorker = require('./emailWorker');

module.exports = {
  router,
  registerEmailWorker: emailWorker.registerEmailWorker,
  registerEmailDomainListeners: emailWorker.registerEmailDomainListeners,
};
