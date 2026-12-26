import { describe, expect, it } from 'vitest';
import { csvToTransactions, parseCSV, toCSV } from './exporters';

const categories = [{ id: 'food', name: 'Food & Groceries' }];
const transactions = [
  {
    id: '1',
    type: 'expense',
    amount: 250.5,
    description: 'Lunch, with "friends"',
    category: 'food',
    date: '2024-05-10',
    note: 'line1',
  },
];

describe('toCSV', () => {
  it('writes a header row and escapes quotes and commas', () => {
    const csv = toCSV(transactions, categories);
    const [header, row] = csv.split('\r\n');
    expect(header).toBe('Date,Type,Description,Category,Amount,Note');
    expect(row).toContain('"Lunch, with ""friends"""');
    expect(row).toContain('250.50');
    expect(row).toContain('Food & Groceries');
  });
});

describe('parseCSV', () => {
  it('parses quoted fields containing commas and newlines', () => {
    const rows = parseCSV('a,b\n"x,1","y\n2"');
    expect(rows).toEqual([
      ['a', 'b'],
      ['x,1', 'y\n2'],
    ]);
  });

  it('skips blank lines', () => {
    expect(parseCSV('a,b\n\n1,2')).toHaveLength(2);
  });
});

describe('csvToTransactions', () => {
  it('round-trips an exported file', () => {
    const parsed = csvToTransactions(toCSV(transactions, categories));
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({
      date: '2024-05-10',
      type: 'Expense',
      description: 'Lunch, with "friends"',
      category: 'Food & Groceries',
      amount: 250.5,
    });
  });

  it('maps alternative header names and strips currency symbols', () => {
    const parsed = csvToTransactions('Name,Amount (KES),Date,Type\nSalary,"KES 1,000",2024-05-01,Income');
    expect(parsed[0]).toMatchObject({ description: 'Salary', amount: 1000, type: 'Income' });
  });

  it('returns nothing for an empty or header-only file', () => {
    expect(csvToTransactions('')).toEqual([]);
    expect(csvToTransactions('Date,Amount')).toEqual([]);
  });
});
