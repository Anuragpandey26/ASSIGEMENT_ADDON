const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Escapes and sanitizes a single CSV cell against formula injection and RFC 4180 quoting.
 */
function sanitizeCsvCell(value) {
  if (value === null || value === undefined) return '';

  let str = Array.isArray(value) ? value.join('; ') : String(value);

  if (FORMULA_PREFIX.test(str)) {
    str = `'${str}`;
  }

  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

function toCsv(headers, rows) {
  const headerLine = headers.map(sanitizeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(sanitizeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}

module.exports = {
  sanitizeCsvCell,
  toCsv,
};
