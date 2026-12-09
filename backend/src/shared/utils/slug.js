const crypto = require('crypto');

/**
 * Converts text into a URL-safe lowercase slug.
 */
function slugify(text) {
  const base = String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  return base || 'item';
}

/**
 * Appends a short random hex suffix to guarantee uniqueness on slug collision.
 */
function makeUniqueSlug(text) {
  const base = slugify(text);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
}

module.exports = {
  slugify,
  makeUniqueSlug,
};
