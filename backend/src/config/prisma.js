const { PrismaClient } = require('@prisma/client');
const env = require('./env');

let prismaInstance = null;

function buildPrismaDatabaseUrl(rawUrl) {
  const url = new URL(rawUrl);
  if (!url.searchParams.has('connect_timeout')) {
    url.searchParams.set('connect_timeout', '30');
  }
  if (!url.searchParams.has('pool_timeout')) {
    url.searchParams.set('pool_timeout', '30');
  }
  if (!url.searchParams.has('connection_limit')) {
    url.searchParams.set('connection_limit', '5');
  }
  return url.toString();
}

/**
 * Returns the singleton PrismaClient instance connected to Supabase PostgreSQL.
 */
function getPrisma() {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient({
      datasources: {
        db: {
          url: buildPrismaDatabaseUrl(env.DATABASE_URL),
        },
      },
      log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return prismaInstance;
}

/**
 * Executes a callback inside a Prisma interactive transaction.
 */
async function withTransaction(callback) {
  return getPrisma().$transaction(callback, {
    maxWait: 15000,
    timeout: 30000,
  });
}

async function checkConnection() {
  const rows = await getPrisma().$queryRaw`SELECT NOW() AS now`;
  return rows[0];
}

async function closePrisma() {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    prismaInstance = null;
  }
}

/**
 * Normalizes Prisma @db.Date and @db.Time Date objects into API-compatible strings.
 */
function toDateOnlyString(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

function toTimeOnlyString(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().slice(11, 19);
  return String(val);
}

function parseDateOnly(dateStr) {
  if (!dateStr) return null;
  return new Date(`${String(dateStr).slice(0, 10)}T00:00:00.000Z`);
}

function parseTimeOnly(timeStr) {
  if (!timeStr) return null;
  const clean = String(timeStr).trim();
  const hhmmss = clean.length === 5 ? `${clean}:00` : clean;
  return new Date(`1970-01-01T${hhmmss}Z`);
}

function normalizeEventRecord(event) {
  if (!event) return null;
  return {
    ...event,
    event_date: toDateOnlyString(event.event_date),
    end_date: toDateOnlyString(event.end_date),
    start_time: toTimeOnlyString(event.start_time),
    end_time: toTimeOnlyString(event.end_time),
  };
}

module.exports = {
  getPrisma,
  withTransaction,
  checkConnection,
  closePrisma,
  toDateOnlyString,
  toTimeOnlyString,
  parseDateOnly,
  parseTimeOnly,
  normalizeEventRecord,
};
