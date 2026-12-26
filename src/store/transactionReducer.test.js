import { describe, expect, it } from 'vitest';
import { ACTIONS, transactionReducer } from './transactionReducer';
import { createInitialState } from '../utils/storage';

const base = () => createInitialState();

const add = (state, payload) => transactionReducer(state, { type: ACTIONS.ADD_TRANSACTION, payload });

describe('transactionReducer', () => {
  it('adds a transaction with an id and timestamps', () => {
    const state = add(base(), { type: 'expense', amount: '250', description: 'Lunch', category: 'food', date: '2024-05-10' });
    expect(state.transactions).toHaveLength(1);
    expect(state.transactions[0].id).toBeTruthy();
    expect(state.transactions[0].amount).toBe(250);
    expect(state.transactions[0].createdAt).toBeTruthy();
  });

  it('updates a transaction by id, not by index', () => {
    let state = add(base(), { type: 'expense', amount: 1, description: 'A', category: 'food', date: '2024-05-01' });
    state = add(state, { type: 'expense', amount: 2, description: 'B', category: 'food', date: '2024-05-02' });
    const target = state.transactions[1];

    state = transactionReducer(state, {
      type: ACTIONS.UPDATE_TRANSACTION,
      payload: { id: target.id, changes: { amount: 99 } },
    });

    expect(state.transactions.find((t) => t.id === target.id).amount).toBe(99);
    expect(state.transactions.find((t) => t.id !== target.id).amount).toBe(2);
  });

  it('deletes and restores transactions', () => {
    let state = add(base(), { type: 'expense', amount: 5, description: 'A', category: 'food', date: '2024-05-01' });
    const removed = state.transactions[0];

    state = transactionReducer(state, { type: ACTIONS.DELETE_TRANSACTION, payload: removed.id });
    expect(state.transactions).toHaveLength(0);

    state = transactionReducer(state, { type: ACTIONS.RESTORE_TRANSACTIONS, payload: [removed] });
    expect(state.transactions).toHaveLength(1);

    state = transactionReducer(state, { type: ACTIONS.RESTORE_TRANSACTIONS, payload: [removed] });
    expect(state.transactions).toHaveLength(1);
  });

  it('bulk deletes by id set', () => {
    let state = add(base(), { type: 'expense', amount: 1, description: 'A', category: 'food', date: '2024-05-01' });
    state = add(state, { type: 'expense', amount: 2, description: 'B', category: 'food', date: '2024-05-02' });
    const ids = state.transactions.map((t) => t.id);

    state = transactionReducer(state, { type: ACTIONS.DELETE_MANY, payload: ids });
    expect(state.transactions).toHaveLength(0);
  });

  it('imports many transactions and creates missing categories', () => {
    const state = transactionReducer(base(), {
      type: ACTIONS.ADD_MANY,
      payload: [
        { type: 'Expense', amount: 10, description: 'Pet food', category: 'Pet Care', date: '2024-05-01' },
        { type: 'Expense', amount: 0, description: 'Ignored', category: 'food', date: '2024-05-01' },
      ],
    });
    expect(state.transactions).toHaveLength(1);
    expect(state.categories.some((c) => c.id === 'pet-care')).toBe(true);
  });

  it('reassigns transactions when their category is deleted', () => {
    let state = transactionReducer(base(), { type: ACTIONS.ADD_CATEGORY, payload: { name: 'Gym', type: 'expense' } });
    state = add(state, { type: 'expense', amount: 20, description: 'Gym fee', category: 'gym', date: '2024-05-01' });
    state = transactionReducer(state, { type: ACTIONS.SET_BUDGET, payload: { categoryId: 'gym', amount: 500 } });

    state = transactionReducer(state, { type: ACTIONS.DELETE_CATEGORY, payload: 'gym' });

    expect(state.categories.some((c) => c.id === 'gym')).toBe(false);
    expect(state.transactions[0].category).toBe('other-expense');
    expect(state.budgets.gym).toBeUndefined();
  });

  it('refuses to delete the fallback categories', () => {
    const state = transactionReducer(base(), { type: ACTIONS.DELETE_CATEGORY, payload: 'other-expense' });
    expect(state.categories.some((c) => c.id === 'other-expense')).toBe(true);
  });

  it('removes a budget when the amount is cleared', () => {
    let state = transactionReducer(base(), { type: ACTIONS.SET_BUDGET, payload: { categoryId: 'food', amount: 100 } });
    expect(state.budgets.food).toBe(100);
    state = transactionReducer(state, { type: ACTIONS.SET_BUDGET, payload: { categoryId: 'food', amount: 0 } });
    expect(state.budgets.food).toBeUndefined();
  });

  it('toggles the theme and merges settings', () => {
    let state = transactionReducer({ ...base(), theme: 'light' }, { type: ACTIONS.TOGGLE_THEME });
    expect(state.theme).toBe('dark');
    state = transactionReducer(state, { type: ACTIONS.UPDATE_SETTINGS, payload: { currency: 'USD' } });
    expect(state.settings.currency).toBe('USD');
    expect(state.settings.pageSize).toBe(10);
  });

  it('resets data but keeps the chosen theme', () => {
    let state = add({ ...base(), theme: 'dark' }, { type: 'expense', amount: 5, description: 'A', category: 'food', date: '2024-05-01' });
    state = transactionReducer(state, { type: ACTIONS.RESET_STATE });
    expect(state.transactions).toHaveLength(0);
    expect(state.theme).toBe('dark');
  });

  it('adopts a synced payload including its theme', () => {
    const state = transactionReducer(
      { ...base(), theme: 'light' },
      {
        type: ACTIONS.SYNC_STATE,
        payload: {
          theme: 'dark',
          transactions: [{ type: 'expense', amount: 12, description: 'Remote', category: 'food', date: '2024-05-01' }],
        },
      },
    );
    expect(state.theme).toBe('dark');
    expect(state.transactions).toHaveLength(1);
  });

  it('keeps the local theme when restoring a backup', () => {
    const state = transactionReducer(
      { ...base(), theme: 'dark' },
      { type: ACTIONS.REPLACE_STATE, payload: { theme: 'light', transactions: [] } },
    );
    expect(state.theme).toBe('dark');
  });

  it('ignores unknown actions', () => {
    const state = base();
    expect(transactionReducer(state, { type: 'nope' })).toBe(state);
  });
});
