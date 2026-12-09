const fs = require('fs');
const path = require('path');

const LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const currentLevel = process.env.NODE_ENV === 'production' ? LEVELS.info : LEVELS.debug;

function formatLog(level, message, meta) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(meta && Object.keys(meta).length > 0 ? { meta } : {}),
  };
  return JSON.stringify(entry);
}

const logger = {
  error(message, meta) {
    if (currentLevel >= LEVELS.error) console.error(formatLog('error', message, meta));
  },
  warn(message, meta) {
    if (currentLevel >= LEVELS.warn) console.warn(formatLog('warn', message, meta));
  },
  info(message, meta) {
    if (currentLevel >= LEVELS.info) console.log(formatLog('info', message, meta));
  },
  debug(message, meta) {
    if (currentLevel >= LEVELS.debug) console.log(formatLog('debug', message, meta));
  },
};

// Ensure local uploads directory exists when needed
function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
  return path.resolve(dirPath);
}

logger.ensureDir = ensureDir;

module.exports = logger;
