import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../constants';
import {
  forgetLegacyLocalData,
  readLegacyLocalState,
  sanitizeState,
  sanitizeTransaction,
} from './storage';
import { ACCOUNTS_KEY, SESSION_KEY } from '../constants';

describe('sanitizeTransaction', () => {
  it('normalises type, amount and category', () => {
    const tx = sanitizeTransaction({ type: 'INCOME', amount: '-45.6', category: 'Food & Groceries', date: 'bad' }, [
      { id: 'food', name: 'Food & Groceries', type: 'expense' },
    ]);
    expect(tx.type).toBe('income');
    expect(tx.amount).toBeCloseTo(45.6);
    expect(tx.category).toBe('food');
    expect(tx.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(tx.id).toBeTruthy();
  });

  it('assigns a fallback category when none is given', () => {
    expect(sanitizeTransaction({ type: 'expense', amount: 1 }).category).toBe('other-expense');
    expect(sanitizeTransaction({ type: 'income', amount: 1 }).category).toBe('other-income');
  });
});

describe('sanitizeState', () => {
  it('returns defaults for junk input', () => {
    expect(sanitizeState(null).categories.length).toBeGreaterThan(0);
    expect(sanitizeState('nope').transactions).toEqual([]);
  });

  it('drops budgets for unknown categories and non-positive limits', () => {
    const state = sanitizeState({ budgets: { food: 100, ghost: 50, housing: 0 } });
    expect(state.budgets).toEqual({ food: 100 });
  });

  it('creates categories referenced by transactions', () => {
    const state = sanitizeState({
      transactions: [{ type: 'expense', amount: 10, category: 'pet-care', date: '2024-05-01' }],
    });
    expect(state.categories.some((c) => c.id === 'pet-care')).toBe(true);
  });
});

describe('bill sanitisation', () => {
  it('keeps a null run amount null rather than coercing it to zero', () => {
    const state = sanitizeState({
      bills: [{ id: 'b1', name: 'Netflix', category: 'entertainment', amount: 700, dueDay: 10 }],
      billRuns: { '2026-08': { b1: { status: 'skipped', amount: null, transactionId: null } } },
    });
    expect(state.billRuns['2026-08'].b1.amount).toBeNull();
  });

  it('drops runs for bills that no longer exist', () => {
    const state = sanitizeState({
      bills: [],
      billRuns: { '2026-08': { ghost: { status: 'paid', amount: 10, transactionId: 't' } } },
    });
    expect(state.billRuns).toEqual({});
  });

  it('ignores malformed month keys and clamps the due day', () => {
    const state = sanitizeState({
      bills: [{ id: 'b1', name: 'Rent', category: 'housing', amount: 14000, dueDay: 45 }],
      billRuns: { 'not-a-month': { b1: { status: 'paid' } } },
    });
    expect(state.bills[0].dueDay).toBe(28);
    expect(state.billRuns).toEqual({});
  });

  it('defaults a v2 payload to empty bills', () => {
    const state = sanitizeState({ transactions: [] });
    expect(state.bills).toEqual([]);
    expect(state.billRuns).toEqual({});
    expect(state.version).toBe(3);
  });
});

describe('legacy local data', () => {
  beforeEach(() => window.localStorage.clear());

  it('returns null when this browser has no old books', () => {
    expect(readLegacyLocalState()).toBeNull();
  });

  it('reads the old shared key and sanitises it', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ transactions: [{ type: 'Expense', amount: 300, description: 'Rent', category: 'Housing', date: '2024-04-01' }] }),
    );

    const legacy = readLegacyLocalState();
    expect(legacy.key).toBe(STORAGE_KEY);
    expect(legacy.state.transactions[0]).toMatchObject({ type: 'expense', amount: 300, description: 'Rent' });
  });

  it('finds books saved under a per-account key from the old version', () => {
    window.localStorage.setItem(
      `${STORAGE_KEY}.user_abc`,
      JSON.stringify({ transactions: [{ description: 'Groceries', amount: 90, date: '2024-04-02' }] }),
    );

    expect(readLegacyLocalState().key).toBe(`${STORAGE_KEY}.user_abc`);
  });

  it('ignores corrupted or empty copies', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json');
    window.localStorage.setItem(`${STORAGE_KEY}.user_empty`, JSON.stringify({ transactions: [] }));
    expect(readLegacyLocalState()).toBeNull();
  });

  it('does not remove anything when reading', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ transactions: [{ description: 'Rent', amount: 1 }] }));
    readLegacyLocalState();
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it('forgets the migrated copy and the old password store', () => {
    window.localStorage.setItem(STORAGE_KEY, '{}');
    window.localStorage.setItem(ACCOUNTS_KEY, '[]');
    window.localStorage.setItem(SESSION_KEY, '{}');

    forgetLegacyLocalData(STORAGE_KEY);

    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(ACCOUNTS_KEY)).toBeNull();
    expect(window.localStorage.getItem(SESSION_KEY)).toBeNull();
  });
});
