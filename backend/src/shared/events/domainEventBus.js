const { EventEmitter } = require('events');
const logger = require('../utils/logger');

const DOMAIN_EVENTS = {
  REGISTRATION_CONFIRMED: 'registration.confirmed',
};

const bus = new EventEmitter();

function emitDomainEvent(eventName, payload) {
  setImmediate(() => {
    try {
      bus.emit(eventName, payload);
    } catch (err) {
      logger.error('Unhandled domain event listener error', {
        eventName,
        error: err.message,
      });
    }
  });
}

function onDomainEvent(eventName, handler) {
  bus.on(eventName, (payload) => {
    Promise.resolve(handler(payload)).catch((err) => {
      logger.error('Async domain event listener failed', {
        eventName,
        error: err.message,
      });
    });
  });
}

module.exports = {
  DOMAIN_EVENTS,
  emitDomainEvent,
  onDomainEvent,
};
