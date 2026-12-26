import { describe, expect, it } from 'vitest';
import { BILL_STATUS } from '../constants';
import { billDueDate, billHistory, billTotals, billsForMonth, carryForwardAmounts } from './bills';

const bill = (overrides) => ({
  id: 'b1',
  name: 'Rent',
  category: 'housing',
  amount: 14000,
  dueDay: 1,
  active: true,
  note: '',
  createdAt: '2026-07-01T00:00:00.000Z',
  ...overrides,
});

const bills = [
  bill(),
  bill({ id: 'b2', name: 'Internet', category: 'utilities', amount: 4100, dueDay: 5 }),
  bill({ id: 'b3', name: 'Netflix', category: 'entertainment', amount: 700, dueDay: 12 }),
];

describe('billDueDate', () => {
  it('builds the due date inside the month', () => {
    expect(billDueDate('2026-08', 5)).toBe('2026-08-05');
  });

  it('clamps to the last day of a short month', () => {
    expect(billDueDate('2026-02', 28)).toBe('2026-02-28');
  });
});

describe('billsForMonth', () => {
  it('lists every active bill with its usual amount', () => {
    const rows = billsForMonth(bills, {}, '2026-08', { today: '2026-08-10' });
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.name)).toEqual(['Rent', 'Internet', 'Netflix']);
    expect(rows[0].status).toBe(BILL_STATUS.DUE);
  });

  it('sorts by due date', () => {
    const rows = billsForMonth(bills, {}, '2026-08');
    expect(rows.map((r) => r.dueDate)).toEqual(['2026-08-01', '2026-08-05', '2026-08-12']);
  });

  it('keeps the usual amount for a skipped bill', () => {
    const runs = { '2026-08': { b3: { status: BILL_STATUS.SKIPPED, amount: null, transactionId: null } } };
    const netflix = billsForMonth(bills, runs, '2026-08').find((r) => r.id === 'b3');
    expect(netflix.amount).toBe(700);
    expect(netflix.status).toBe(BILL_STATUS.SKIPPED);
  });

  it('applies a per-month amount override and flags it as changed', () => {
    const runs = { '2026-08': { b2: { status: BILL_STATUS.DUE, amount: 2999, transactionId: null } } };
    const internet = billsForMonth(bills, runs, '2026-08').find((r) => r.id === 'b2');
    expect(internet.amount).toBe(2999);
    expect(internet.baseAmount).toBe(4100);
    expect(internet.changedFromBase).toBe(true);
  });

  it('marks pending bills past their due date as overdue', () => {
    const rows = billsForMonth(bills, {}, '2026-08', { today: '2026-08-10' });
    expect(rows.find((r) => r.id === 'b1').overdue).toBe(true);
    expect(rows.find((r) => r.id === 'b3').overdue).toBe(false);
  });

  it('never marks a paid bill as overdue', () => {
    const runs = { '2026-08': { b1: { status: BILL_STATUS.PAID, amount: null, transactionId: 'tx1' } } };
    const rows = billsForMonth(bills, runs, '2026-08', { today: '2026-08-20' });
    expect(rows.find((r) => r.id === 'b1').overdue).toBe(false);
  });

  it('hides inactive bills unless that month has an entry', () => {
    const paused = [bill(), bill({ id: 'b2', name: 'Internet', active: false })];
    expect(billsForMonth(paused, {}, '2026-08')).toHaveLength(1);

    const runs = { '2026-08': { b2: { status: BILL_STATUS.PAID, amount: 4100, transactionId: 'tx9' } } };
    expect(billsForMonth(paused, runs, '2026-08')).toHaveLength(2);
  });
});

describe('billTotals', () => {
  it('splits the month into paid and outstanding', () => {
    const runs = {
      '2026-08': {
        b1: { status: BILL_STATUS.PAID, amount: null, transactionId: 'tx1' },
        b2: { status: BILL_STATUS.DUE, amount: 2999, transactionId: null },
      },
    };
    const totals = billTotals(billsForMonth(bills, runs, '2026-08'));

    expect(totals.billed).toBe(14000 + 2999 + 700);
    expect(totals.paid).toBe(14000);
    expect(totals.outstanding).toBe(2999 + 700);
    expect(totals.paidCount).toBe(1);
    expect(totals.dueCount).toBe(3);
    expect(totals.settled).toBe(false);
  });

  it('excludes skipped bills from the totals', () => {
    const runs = { '2026-08': { b3: { status: BILL_STATUS.SKIPPED, amount: null, transactionId: null } } };
    const totals = billTotals(billsForMonth(bills, runs, '2026-08'));

    expect(totals.billed).toBe(14000 + 4100);
    expect(totals.skippedCount).toBe(1);
    expect(totals.dueCount).toBe(2);
  });

  it('reports a fully paid month as settled', () => {
    const runs = {
      '2026-08': {
        b1: { status: BILL_STATUS.PAID, amount: null, transactionId: 'a' },
        b2: { status: BILL_STATUS.PAID, amount: null, transactionId: 'b' },
        b3: { status: BILL_STATUS.PAID, amount: null, transactionId: 'c' },
      },
    };
    const totals = billTotals(billsForMonth(bills, runs, '2026-08'));
    expect(totals.settled).toBe(true);
    expect(totals.percentPaid).toBe(100);
    expect(totals.outstanding).toBe(0);
  });

  it('handles a month with no bills', () => {
    expect(billTotals([])).toMatchObject({ billed: 0, paid: 0, outstanding: 0, total: 0 });
  });
});

describe('carryForwardAmounts', () => {
  it('picks up last month\u2019s corrected amounts', () => {
    const runs = { '2026-07': { b2: { status: BILL_STATUS.PAID, amount: 2999, transactionId: 'x' } } };
    expect(carryForwardAmounts(runs, '2026-08')).toEqual({ b2: 2999 });
  });

  it('returns nothing when the previous month is untouched', () => {
    expect(carryForwardAmounts({}, '2026-08')).toEqual({});
  });
});

describe('billHistory', () => {
  it('summarises recorded months oldest first', () => {
    const runs = { '2026-07': { b1: { status: BILL_STATUS.PAID, amount: null, transactionId: 'x' } } };
    const history = billHistory(bills, runs, '2026-08', 3);

    expect(history.map((h) => h.key)).toEqual(['2026-07', '2026-08']);
    expect(history[0].paid).toBe(14000);
    expect(history[1].paid).toBe(0);
  });

  it('skips months that predate the bills instead of inventing totals', () => {
    const history = billHistory(bills, {}, '2026-08', 6);
    expect(history.map((h) => h.key)).toEqual(['2026-08']);
  });
});
