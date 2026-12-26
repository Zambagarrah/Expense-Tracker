// Stable unique identifiers with a fallback for older/non-secure environments.
export function createId(prefix = 'tx') {
  const globalCrypto = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (globalCrypto?.randomUUID) return `${prefix}_${globalCrypto.randomUUID()}`;
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

// Turns a free-form label into a slug usable as a category id.
export function slugify(value = '') {
  const slug = String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || createId('cat');
}
