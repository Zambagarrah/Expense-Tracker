export const MIN_PASSWORD = 8;
// bcrypt only reads the first 72 bytes, so longer passwords would be silently truncated.
export const MAX_PASSWORD = 72;

export function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function validateCredentials({ email, password } = {}) {
  const errors = {};
  const normalized = normalizeEmail(email);

  if (normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    errors.email = 'Enter a valid email address.';
  }

  if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
    errors.password = `Password must be at least ${MIN_PASSWORD} characters.`;
  } else if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD) {
    errors.password = `Password must be ${MAX_PASSWORD} bytes or fewer.`;
  }

  return { email: normalized, errors };
}

/** Light shape check. The frontend sanitises the data again when it loads. */
export function isValidState(state) {
  return (
    state !== null &&
    typeof state === 'object' &&
    !Array.isArray(state) &&
    Array.isArray(state.transactions) &&
    Array.isArray(state.categories) &&
    Array.isArray(state.bills)
  );
}
