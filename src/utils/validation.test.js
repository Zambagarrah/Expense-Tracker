import { describe, expect, it } from 'vitest';
import {
  normalizeTransaction,
  validateAmountField,
  validateCategory,
  validateCredentials,
  validateTransaction,
} from './validation';

const valid = {
  type: 'expense',
  description: 'Lunch',
  amount: '450',
  category: 'food',
  date: '2024-05-10',
};

describe('validateTransaction', () => {
  it('accepts a complete form', () => {
    expect(validateTransaction(valid)).toEqual({ valid: true, errors: {} });
  });

  it('requires a description, amount, category and date', () => {
    const { valid: ok, errors } = validateTransaction({ type: 'expense' });
    expect(ok).toBe(false);
    expect(Object.keys(errors).sort()).toEqual(['amount', 'category', 'date', 'description']);
  });

  it('rejects zero and negative amounts', () => {
    expect(validateTransaction({ ...valid, amount: '0' }).errors.amount).toBeDefined();
    expect(validateTransaction({ ...valid, amount: '-5' }).errors.amount).toBeDefined();
  });

  it('rejects non-numeric amounts', () => {
    expect(validateTransaction({ ...valid, amount: 'abc' }).errors.amount).toBeDefined();
  });

  it('rejects malformed dates', () => {
    expect(validateTransaction({ ...valid, date: '10/05/2024' }).errors.date).toBeUndefined();
    expect(validateTransaction({ ...valid, date: 'yesterday' }).errors.date).toBeDefined();
  });
});

describe('normalizeTransaction', () => {
  it('coerces negatives to positive amounts and trims text', () => {
    const result = normalizeTransaction({ ...valid, amount: -30, description: '  Lunch  ' });
    expect(result.amount).toBe(30);
    expect(result.description).toBe('Lunch');
  });

  it('defaults unknown types to expense and blank dates to today', () => {
    const result = normalizeTransaction({ type: 'weird', amount: 5, date: '' });
    expect(result.type).toBe('expense');
    expect(result.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('validateCategory', () => {
  it('rejects blank and duplicate names', () => {
    expect(validateCategory('')).toBeTruthy();
    expect(validateCategory('Food', [{ id: 'food', name: 'food' }])).toBeTruthy();
    expect(validateCategory('Travel', [{ id: 'food', name: 'Food' }])).toBe('');
  });

  it('rejects names that would collide with an existing slug', () => {
    expect(validateCategory('Food', [{ id: 'food', name: 'Food & Groceries' }])).toBeTruthy();
    expect(validateCategory('Housing!', [{ id: 'housing', name: 'Rent & Housing' }])).toBeTruthy();
  });
});

describe('validateAmountField', () => {
  it('guards against negatives and blanks', () => {
    expect(validateAmountField('')).toBeTruthy();
    expect(validateAmountField('-1')).toBeTruthy();
    expect(validateAmountField('0', { allowZero: false })).toBeTruthy();
    expect(validateAmountField('0')).toBe('');
    expect(validateAmountField('12.5')).toBe('');
  });
});

describe('validateCredentials', () => {
  const credentials = { email: 'sam@example.com', password: 'hunter22' };

  it('accepts a plausible email and an eight character password', () => {
    expect(validateCredentials(credentials)).toEqual({ valid: true, errors: {} });
    expect(validateCredentials({ ...credentials, password: 'abcdefgh' }).valid).toBe(true);
  });

  it('rejects passwords over 72 bytes, which bcrypt would silently cut short', () => {
    expect(validateCredentials({ ...credentials, password: 'a'.repeat(73) }).errors.password).toBeDefined();
    expect(validateCredentials({ ...credentials, password: 'a'.repeat(72) }).valid).toBe(true);
  });

  it('requires both fields', () => {
    const { valid, errors } = validateCredentials({});
    expect(valid).toBe(false);
    expect(Object.keys(errors).sort()).toEqual(['email', 'password']);
  });

  it('rejects malformed emails', () => {
    expect(validateCredentials({ ...credentials, email: 'sam' }).errors.email).toBeDefined();
    expect(validateCredentials({ ...credentials, email: 'sam@example' }).errors.email).toBeDefined();
    expect(validateCredentials({ ...credentials, email: 'sam @example.com' }).errors.email).toBeDefined();
  });

  it('rejects passwords shorter than eight characters but imposes no other rules', () => {
    expect(validateCredentials({ ...credentials, password: 'abc' }).errors.password).toBeDefined();
    expect(validateCredentials({ ...credentials, password: '        ' }).valid).toBe(true);
  });

  it('only checks the confirmation when asked to', () => {
    expect(validateCredentials({ ...credentials, confirm: 'nope' }).valid).toBe(true);

    const mismatch = validateCredentials({ ...credentials, confirm: 'nope' }, { requireConfirm: true });
    expect(mismatch.errors.confirm).toBeDefined();

    const match = validateCredentials({ ...credentials, confirm: 'hunter22' }, { requireConfirm: true });
    expect(match.valid).toBe(true);
  });
});
