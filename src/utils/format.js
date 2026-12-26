import { CURRENCIES } from '../constants';

const currencyFormatters = new Map();

function getLocale(currency) {
  return CURRENCIES.find((c) => c.code === currency)?.locale ?? 'en-US';
}

/** Formats a number as a currency string, tolerating bad input. */
export function formatCurrency(value, currency = 'KES', options = {}) {
  const amount = Number.isFinite(Number(value)) ? Number(value) : 0;
  const { compact = false } = options;
  const key = `${currency}|${compact}`;

  if (!currencyFormatters.has(key)) {
    try {
      currencyFormatters.set(
        key,
        new Intl.NumberFormat(getLocale(currency), {
          style: 'currency',
          currency,
          notation: compact ? 'compact' : 'standard',
          maximumFractionDigits: compact ? 1 : 2,
          minimumFractionDigits: compact ? 0 : 2,
        }),
      );
    } catch {
      currencyFormatters.set(key, {
        format: (n) => `${currency} ${n.toFixed(compact ? 0 : 2)}`,
      });
    }
  }
  return currencyFormatters.get(key).format(amount);
}

/** Formats a plain number with thousand separators. */
export function formatNumber(value, digits = 2) {
  const amount = Number.isFinite(Number(value)) ? Number(value) : 0;
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatPercent(value, digits = 0) {
  const amount = Number.isFinite(Number(value)) ? Number(value) : 0;
  return `${amount.toFixed(digits)}%`;
}

/** Today's date as YYYY-MM-DD in the user's local timezone. */
export function todayISO() {
  return toISODate(new Date());
}

/** Converts a Date to YYYY-MM-DD without UTC drift. */
export function toISODate(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const month = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

/** Parses YYYY-MM-DD as a local date (avoids the UTC midnight shift). */
export function parseISODate(value) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value).trim());
  if (match) {
    const [, y, m, d] = match;
    return new Date(Number(y), Number(m) - 1, Number(d));
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDate(value, options = { day: '2-digit', month: 'short', year: 'numeric' }) {
  const date = parseISODate(value);
  if (!date) return '—';
  return date.toLocaleDateString(undefined, options);
}

/** Relative label such as "Today", "Yesterday" or a formatted date. */
export function formatRelativeDay(value) {
  const date = parseISODate(value);
  if (!date) return '—';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((date - today) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === -1) return 'Yesterday';
  if (diffDays === 1) return 'Tomorrow';
  return formatDate(value);
}

/** YYYY-MM key used for month bucketing. */
export function monthKey(value) {
  const date = parseISODate(value);
  if (!date) return '';
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}`;
}

export function currentMonthKey() {
  return monthKey(todayISO());
}

export function monthLabel(key, options = { month: 'short', year: '2-digit' }) {
  if (!key) return '';
  const [year, month] = key.split('-').map(Number);
  if (!year || !month) return key;
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, options);
}

/** Adds (or subtracts) months from a YYYY-MM key. */
export function shiftMonthKey(key, delta) {
  const [year, month] = String(key).split('-').map(Number);
  if (!year || !month) return key;
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}`;
}

/** First and last day (ISO) of a YYYY-MM key. */
export function monthRange(key) {
  const [year, month] = String(key).split('-').map(Number);
  if (!year || !month) return { from: '', to: '' };
  return {
    from: toISODate(new Date(year, month - 1, 1)),
    to: toISODate(new Date(year, month, 0)),
  };
}
