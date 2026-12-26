import { describe, expect, it } from 'vitest';
import { ACTIONS, transactionReducer } from './transactionReducer';
import { createInitialState } from '../utils/storage';
import { BILL_STATUS } from '../constants';

const base = () => createInitialState();

const withBill = (overrides = {}) =>
  transactionReducer(base(), {
    type: ACTIONS.ADD_BILL,
    payload: { name: 'Rent', category: 'housing', amount: 14000, dueDay: 1, ...overrides },
  });

describe('bill actions', () => {
  it('adds a bill with a generated id and clamped due day', () => {
    const state = withBill({ dueDay: 99 });
    expect(state.bills).toHaveLength(1);
    expect(state.bills[0].id).toBeTruthy();
    expect(state.bills[0].dueDay).toBe(28);
    expect(state.bills[0].active).toBe(true);
  });

  it('falls back to a valid category', () => {
    const state = withBill({ category: 'does-not-exist' });
    expect(state.bills[0].category).toBe('other-expense');
  });

  it('records a transaction when a bill is paid', () => {
    let state = withBill();
    const billId = state.bills[0].id;

    state = transactionReducer(state, { type: ACTIONS.PAY_BILL, payload: { month: '2026-08', billId } });

    expect(state.transactions).toHaveLength(1);
    expect(state.transactions[0]).toMatchObject({
      description: 'Rent',
      amount: 14000,
      category: 'housing',
      date: '2026-08-01',
      type: 'expense',
      billId,
      billMonth: '2026-08',
    });
    expect(state.billRuns['2026-08'][billId]).toMatchObject({
      status: BILL_STATUS.PAID,
      transactionId: state.transactions[0].id,
    });
  });

  it('is idempotent when paying twice', () => {
    let state = withBill();
    const billId = state.bills[0].id;
    state = transactionReducer(state, { type: ACTIONS.PAY_BILL, payload: { month: '2026-08', billId } });
    const after = transactionReducer(state, { type: ACTIONS.PAY_BILL, payload: { month: '2026-08', billId } });

    expect(after).toBe(state);
    expect(after.transactions).toHaveLength(1);
  });

  it('removes the transaction when a payment is reversed', () => {
    let state = withBill();
    const billId = state.bills[0].id;
    state = transactionReducer(state, { type: ACTIONS.PAY_BILL, payload: { month: '2026-08', billId } });
    state = transactionReducer(state, { type: ACTIONS.UNPAY_BILL, payload: { month: '2026-08', billId } });

    expect(state.transactions).toHaveLength(0);
    expect(state.billRuns['2026-08'][billId].status).toBe(BILL_STATUS.DUE);
  });

  it('uses the month override amount when paying', () => {
    let state = withBill({ name: 'Internet', category: 'utilities', amount: 4100, dueDay: 5 });
    const billId = state.bills[0].id;

    state = transactionReducer(state, {
      type: ACTIONS.SET_BILL_AMOUNT,
      payload: { month: '2026-08', billId, amount: 2999 },
    });
    state = transactionReducer(state, { type: ACTIONS.PAY_BILL, payload: { month: '2026-08', billId } });

    expect(state.transactions[0].amount).toBe(2999);
    // The usual amount is untouched for other months.
    expect(state.bills[0].amount).toBe(4100);
  });

  it('keeps a paid transaction in step when the amount is corrected', () => {
    let state = withBill();
    const billId = state.bills[0].id;
    state = transactionReducer(state, { type: ACTIONS.PAY_BILL, payload: { month: '2026-08', billId } });
    state = transactionReducer(state, {
      type: ACTIONS.SET_BILL_AMOUNT,
      payload: { month: '2026-08', billId, amount: 15000 },
    });

    expect(state.transactions[0].amount).toBe(15000);
    expect(state.billRuns['2026-08'][billId].status).toBe(BILL_STATUS.PAID);
  });

  it('drops the transaction when a paid bill is skipped', () => {
    let state = withBill();
    const billId = state.bills[0].id;
    state = transactionReducer(state, { type: ACTIONS.PAY_BILL, payload: { month: '2026-08', billId } });
    state = transactionReducer(state, { type: ACTIONS.SKIP_BILL, payload: { month: '2026-08', billId } });

    expect(state.transactions).toHaveLength(0);
    expect(state.billRuns['2026-08'][billId].status).toBe(BILL_STATUS.SKIPPED);
  });

  it('clears the month entry entirely on reset', () => {
    let state = withBill();
    const billId = state.bills[0].id;
    state = transactionReducer(state, { type: ACTIONS.SKIP_BILL, payload: { month: '2026-08', billId } });
    state = transactionReducer(state, { type: ACTIONS.RESET_BILL, payload: { month: '2026-08', billId } });

    expect(state.billRuns['2026-08']).toBeUndefined();
  });

  it('un-ticks a bill when its transaction is deleted from the ledger', () => {
    let state = withBill();
    const billId = state.bills[0].id;
    state = transactionReducer(state, { type: ACTIONS.PAY_BILL, payload: { month: '2026-08', billId } });
    const txId = state.transactions[0].id;

    state = transactionReducer(state, { type: ACTIONS.DELETE_TRANSACTION, payload: txId });

    expect(state.transactions).toHaveLength(0);
    expect(state.billRuns['2026-08'][billId]).toMatchObject({ status: BILL_STATUS.DUE, transactionId: null });
  });

  it('re-ticks the bill when that deletion is undone', () => {
    let state = withBill();
    const billId = state.bills[0].id;
    state = transactionReducer(state, { type: ACTIONS.PAY_BILL, payload: { month: '2026-08', billId } });
    const removed = state.transactions[0];

    state = transactionReducer(state, { type: ACTIONS.DELETE_TRANSACTION, payload: removed.id });
    state = transactionReducer(state, { type: ACTIONS.RESTORE_TRANSACTIONS, payload: [removed] });

    expect(state.transactions).toHaveLength(1);
    expect(state.billRuns['2026-08'][billId]).toMatchObject({
      status: BILL_STATUS.PAID,
      transactionId: removed.id,
    });
  });

  it('keeps recorded payments when the bill itself is deleted', () => {
    let state = withBill();
    const billId = state.bills[0].id;
    state = transactionReducer(state, { type: ACTIONS.PAY_BILL, payload: { month: '2026-08', billId } });

    state = transactionReducer(state, { type: ACTIONS.DELETE_BILL, payload: billId });

    expect(state.bills).toHaveLength(0);
    expect(state.billRuns['2026-08']).toBeUndefined();
    expect(state.transactions).toHaveLength(1);
  });

  it('updates a bill without losing its identity', () => {
    let state = withBill();
    const billId = state.bills[0].id;
    state = transactionReducer(state, {
      type: ACTIONS.UPDATE_BILL,
      payload: { id: billId, changes: { amount: 15000, active: false } },
    });

    expect(state.bills[0].id).toBe(billId);
    expect(state.bills[0].amount).toBe(15000);
    expect(state.bills[0].active).toBe(false);
  });
});
