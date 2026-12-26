import { TX_TYPES } from '../constants';
import { parseISODate, todayISO } from './format';
import { slugify } from './id';

const MAX_AMOUNT = 1_000_000_000_000;

/** Normalises raw form input into a persisted transaction shape. */
export function normalizeTransaction(input = {}) {
  const type = input.type === TX_TYPES.INCOME ? TX_TYPES.INCOME : TX_TYPES.EXPENSE;
  return {
    type,
    amount: Math.abs(Number(input.amount) || 0),
    description: String(input.description ?? '').trim(),
    category: String(input.category ?? '').trim(),
    date: String(input.date ?? '').trim() || todayISO(),
    note: String(input.note ?? '').trim(),
  };
}

/**
 * Validates a transaction form.
 * @returns {{ valid: boolean, errors: Record<string,string> }}
 */
export function validateTransaction(form = {}) {
  const errors = {};

  const description = String(form.description ?? '').trim();
  if (!description) errors.description = 'Description is required.';
  else if (description.length > 80) errors.description = 'Keep the description under 80 characters.';

  const rawAmount = form.amount;
  const amount = Number(rawAmount);
  if (rawAmount === '' || rawAmount === null || rawAmount === undefined) {
    errors.amount = 'Amount is required.';
  } else if (!Number.isFinite(amount)) {
    errors.amount = 'Amount must be a number.';
  } else if (amount <= 0) {
    errors.amount = 'Amount must be greater than zero.';
  } else if (amount > MAX_AMOUNT) {
    errors.amount = 'Amount is unrealistically large.';
  }

  if (!form.category) errors.category = 'Pick a category.';

  const date = parseISODate(form.date);
  if (!form.date) errors.date = 'Date is required.';
  else if (!date) errors.date = 'Use a valid date.';
  else if (date.getFullYear() < 1970) errors.date = 'Date is too far in the past.';

  if (form.type !== TX_TYPES.INCOME && form.type !== TX_TYPES.EXPENSE) {
    errors.type = 'Choose income or expense.';
  }

  if (String(form.note ?? '').length > 200) errors.note = 'Notes are limited to 200 characters.';

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateCategory(name, existing = []) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) return 'Category name is required.';
  if (trimmed.length > 30) return 'Category name is too long.';
  // Categories are keyed by slug, so "Food" would collide with "Food & Groceries".
  const id = slugify(trimmed);
  const clash = existing.some((c) => c.name.toLowerCase() === trimmed.toLowerCase() || c.id === id);
  if (clash) return 'That category already exists.';
  return '';
}

export function validateAmountField(value, { allowZero = true } = {}) {
  if (value === '' || value === null || value === undefined) return 'Enter an amount.';
  const num = Number(value);
  if (!Number.isFinite(num)) return 'Enter a valid number.';
  if (num < 0) return 'Amount cannot be negative.';
  if (!allowZero && num === 0) return 'Amount must be greater than zero.';
  if (num > MAX_AMOUNT) return 'Amount is unrealistically large.';
  return '';
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Deliberately light sign-in rules: a plausible email and a password long
 * enough to be worth typing. No character classes, no expiry, no extra fields.
 */
export function validateCredentials(form = {}, { requireConfirm = false } = {}) {
  const errors = {};

  const email = String(form.email ?? '').trim();
  if (!email) errors.email = 'Email is required.';
  else if (email.length > 254 || !EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.';

  const password = String(form.password ?? '');
  if (!password) errors.password = 'Password is required.';
  else if (password.length < 8) errors.password = 'Use at least 8 characters.';
  // bcrypt only reads the first 72 bytes, so longer passwords would be silently cut short.
  else if (new TextEncoder().encode(password).length > 72) {
    errors.password = 'Keep the password to 72 characters or fewer.';
  }

  if (requireConfirm && password && String(form.confirm ?? '') !== password) {
    errors.confirm = 'Passwords do not match.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
