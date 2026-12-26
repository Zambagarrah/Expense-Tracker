import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FILTERS,
  budgetStatus,
  filterTransactions,
  groupByCategory,
  monthlyTotals,
  paginate,
  resolveDateRange,
  sortTransactions,
  summarize,
} from './analytics';

const tx = (overrides) => ({
  id: Math.random().toString(36),
  type: 'expense',
  amount: 100,
  description: 'Item',
  category: 'food',
  date: '2024-05-10',
  note: '',
  createdAt: '2024-05-10T00:00:00.000Z',
  ...overrides,
});

const sample = [
  tx({ id: 'a', type: 'income', amount: 5000, description: 'Salary', category: 'salary', date: '2024-05-01' }),
  tx({ id: 'b', amount: 1200, description: 'Rent', category: 'housing', date: '2024-05-02' }),
  tx({ id: 'c', amount: 300, description: 'Groceries', category: 'food', date: '2024-05-15', note: 'weekly shop' }),
  tx({ id: 'd', amount: 80, description: 'Matatu', category: 'transport', date: '2024-04-20' }),
];

describe('summarize', () => {
  it('adds the opening balance to the net total', () => {
    const result = summarize(sample, 1000);
    expect(result.income).toBe(5000);
    expect(result.expense).toBe(1580);
    expect(result.net).toBe(3420);
    expect(result.balance).toBe(4420);
  });

  it('reports a zero savings rate when there is no income', () => {
    expect(summarize([tx({ amount: 50 })]).savingsRate).toBe(0);
  });

  it('handles an empty ledger', () => {
    expect(summarize([], 250)).toMatchObject({ income: 0, expense: 0, net: 0, balance: 250, count: 0 });
  });
});

describe('filterTransactions', () => {
  it('returns everything by default', () => {
    expect(filterTransactions(sample, DEFAULT_FILTERS)).toHaveLength(4);
  });

  it('filters by type and category', () => {
    expect(filterTransactions(sample, { ...DEFAULT_FILTERS, type: 'income' })).toHaveLength(1);
    expect(filterTransactions(sample, { ...DEFAULT_FILTERS, category: 'food' })).toHaveLength(1);
  });

  it('searches description, note and category', () => {
    expect(filterTransactions(sample, { ...DEFAULT_FILTERS, search: 'rent' })).toHaveLength(1);
    expect(filterTransactions(sample, { ...DEFAULT_FILTERS, search: 'weekly' })).toHaveLength(1);
    expect(filterTransactions(sample, { ...DEFAULT_FILTERS, search: 'nothing' })).toHaveLength(0);
  });

  it('applies a custom date range inclusively', () => {
    const result = filterTransactions(sample, {
      ...DEFAULT_FILTERS,
      datePreset: 'custom',
      from: '2024-05-01',
      to: '2024-05-02',
    });
    expect(result.map((t) => t.id)).toEqual(['a', 'b']);
  });

  it('applies amount bounds', () => {
    const result = filterTransactions(sample, { ...DEFAULT_FILTERS, minAmount: '100', maxAmount: '1200' });
    expect(result.map((t) => t.id).sort()).toEqual(['b', 'c']);
  });
});

describe('sortTransactions', () => {
  it('sorts by date descending by default', () => {
    expect(sortTransactions(sample, 'date', 'desc')[0].id).toBe('c');
  });

  it('sorts by amount ascending', () => {
    expect(sortTransactions(sample, 'amount', 'asc').map((t) => t.amount)).toEqual([80, 300, 1200, 5000]);
  });

  it('does not mutate the input array', () => {
    const input = [...sample];
    sortTransactions(input, 'amount', 'asc');
    expect(input.map((t) => t.id)).toEqual(sample.map((t) => t.id));
  });
});

describe('paginate', () => {
  it('slices a page and clamps out-of-range pages', () => {
    const page = paginate(sample, 99, 2);
    expect(page.page).toBe(2);
    expect(page.items).toHaveLength(2);
    expect(page.totalPages).toBe(2);
    expect(page.end).toBe(4);
  });

  it('handles an empty list', () => {
    expect(paginate([], 1, 10)).toMatchObject({ total: 0, totalPages: 1, start: 0, end: 0 });
  });
});

describe('groupByCategory', () => {
  it('totals expenses per category and computes shares', () => {
    const rows = groupByCategory(sample, [{ id: 'housing', name: 'Rent & Housing', color: '#000' }], 'expense');
    expect(rows[0]).toMatchObject({ id: 'housing', label: 'Rent & Housing', value: 1200 });
    expect(Math.round(rows.reduce((sum, r) => sum + r.share, 0))).toBe(100);
  });
});

describe('monthlyTotals', () => {
  it('buckets transactions into the trailing months', () => {
    const result = monthlyTotals(sample, 3, '2024-05-20');
    expect(result).toHaveLength(3);
    expect(result.at(-1)).toMatchObject({ key: '2024-05', income: 5000, expense: 1500 });
    expect(result.at(-2)).toMatchObject({ key: '2024-04', expense: 80 });
  });
});

describe('budgetStatus', () => {
  const categories = [
    { id: 'food', name: 'Food', color: '#f00' },
    { id: 'housing', name: 'Housing', color: '#00f' },
  ];

  it('flags over-budget categories', () => {
    const status = budgetStatus(sample, { food: 200, housing: 2000 }, categories, '2024-05');
    const food = status.rows.find((r) => r.categoryId === 'food');
    expect(food.status).toBe('over');
    expect(food.remaining).toBe(-100);
    expect(status.overCount).toBe(1);
    expect(status.totalLimit).toBe(2200);
  });

  it('ignores budgets set to zero', () => {
    expect(budgetStatus(sample, { food: 0 }, categories, '2024-05').rows).toHaveLength(0);
  });
});

describe('resolveDateRange', () => {
  it('returns an open range for "all"', () => {
    expect(resolveDateRange('all')).toEqual({ from: '', to: '' });
  });

  it('returns a seven day window ending today', () => {
    const { from, to } = resolveDateRange('7d');
    expect(new Date(to) - new Date(from)).toBe(6 * 86400000);
  });
});
