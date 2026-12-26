import { describe, expect, it } from 'vitest';
import {
  formatCurrency,
  formatPercent,
  monthKey,
  monthLabel,
  monthRange,
  parseISODate,
  shiftMonthKey,
  toISODate,
  todayISO,
} from './format';

describe('formatCurrency', () => {
  it('formats a number with the currency code', () => {
    expect(formatCurrency(1234.5, 'KES')).toMatch(/1,?234/);
    expect(formatCurrency(1234.5, 'KES')).toMatch(/KES|Ksh/i);
  });

  it('falls back to zero for invalid input', () => {
    expect(formatCurrency('abc', 'USD')).toMatch(/0\.00/);
    expect(formatCurrency(undefined, 'USD')).toMatch(/0\.00/);
  });
});

describe('date helpers', () => {
  it('parses YYYY-MM-DD as a local date without UTC drift', () => {
    const date = parseISODate('2024-05-10');
    expect(date.getFullYear()).toBe(2024);
    expect(date.getMonth()).toBe(4);
    expect(date.getDate()).toBe(10);
  });

  it('round-trips through toISODate', () => {
    expect(toISODate(parseISODate('2024-01-05'))).toBe('2024-01-05');
  });

  it('returns today in ISO form', () => {
    expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('derives month keys and shifts across year boundaries', () => {
    expect(monthKey('2024-05-10')).toBe('2024-05');
    expect(shiftMonthKey('2024-01', -1)).toBe('2023-12');
    expect(shiftMonthKey('2024-12', 1)).toBe('2025-01');
  });

  it('computes the first and last day of a month', () => {
    expect(monthRange('2024-02')).toEqual({ from: '2024-02-01', to: '2024-02-29' });
  });

  it('labels months', () => {
    expect(monthLabel('2024-05', { month: 'long', year: 'numeric' })).toMatch(/May/);
  });

  it('rejects invalid dates', () => {
    expect(parseISODate('not-a-date')).toBeNull();
    expect(parseISODate('')).toBeNull();
  });
});

describe('formatPercent', () => {
  it('rounds to whole numbers by default', () => {
    expect(formatPercent(33.333)).toBe('33%');
  });
});
