import { TX_TYPES } from '../constants';
import { monthKey, parseISODate, shiftMonthKey, toISODate, todayISO } from './format';

export const DEFAULT_FILTERS = {
  search: '',
  type: 'all',
  category: 'all',
  datePreset: 'all',
  from: '',
  to: '',
  minAmount: '',
  maxAmount: '',
  sortBy: 'date',
  sortDir: 'desc',
};

/** Resolves a date preset id into a concrete {from,to} ISO range. */
export function resolveDateRange(preset, custom = {}) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  switch (preset) {
    case 'today':
      return { from: toISODate(today), to: toISODate(today) };
    case '7d': {
      const start = new Date(today);
      start.setDate(start.getDate() - 6);
      return { from: toISODate(start), to: toISODate(today) };
    }
    case '30d': {
      const start = new Date(today);
      start.setDate(start.getDate() - 29);
      return { from: toISODate(start), to: toISODate(today) };
    }
    case 'month':
      return {
        from: toISODate(new Date(today.getFullYear(), today.getMonth(), 1)),
        to: toISODate(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
      };
    case 'lastMonth':
      return {
        from: toISODate(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
        to: toISODate(new Date(today.getFullYear(), today.getMonth(), 0)),
      };
    case 'year':
      return {
        from: toISODate(new Date(today.getFullYear(), 0, 1)),
        to: toISODate(new Date(today.getFullYear(), 11, 31)),
      };
    case 'custom':
      return { from: custom.from || '', to: custom.to || '' };
    default:
      return { from: '', to: '' };
  }
}

/** Filters transactions by search text, type, category, date range and amount. */
export function filterTransactions(transactions = [], filters = {}) {
  const f = { ...DEFAULT_FILTERS, ...filters };
  const { from, to } = resolveDateRange(f.datePreset, { from: f.from, to: f.to });
  const term = f.search.trim().toLowerCase();
  const min = f.minAmount === '' ? null : Number(f.minAmount);
  const max = f.maxAmount === '' ? null : Number(f.maxAmount);

  return transactions.filter((tx) => {
    if (f.type !== 'all' && tx.type !== f.type) return false;
    if (f.category !== 'all' && tx.category !== f.category) return false;

    if (term) {
      const haystack = `${tx.description ?? ''} ${tx.note ?? ''} ${tx.category ?? ''}`.toLowerCase();
      if (!haystack.includes(term)) return false;
    }

    if (from && tx.date < from) return false;
    if (to && tx.date > to) return false;

    const amount = Number(tx.amount) || 0;
    if (min !== null && Number.isFinite(min) && amount < min) return false;
    if (max !== null && Number.isFinite(max) && amount > max) return false;

    return true;
  });
}

/** Returns a new sorted array; ties fall back to creation time. */
export function sortTransactions(transactions = [], sortBy = 'date', sortDir = 'desc') {
  const dir = sortDir === 'asc' ? 1 : -1;
  return [...transactions].sort((a, b) => {
    let result = 0;
    switch (sortBy) {
      case 'amount':
        result = (Number(a.amount) || 0) - (Number(b.amount) || 0);
        break;
      case 'description':
        result = String(a.description ?? '').localeCompare(String(b.description ?? ''));
        break;
      case 'category':
        result = String(a.category ?? '').localeCompare(String(b.category ?? ''));
        break;
      case 'type':
        result = String(a.type ?? '').localeCompare(String(b.type ?? ''));
        break;
      default:
        result = String(a.date ?? '').localeCompare(String(b.date ?? ''));
    }
    if (result === 0) {
      result = String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? ''));
    }
    return result * dir;
  });
}

export function paginate(items = [], page = 1, pageSize = 10) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: safePage,
    totalPages,
    total,
    start: total === 0 ? 0 : start + 1,
    end: Math.min(start + pageSize, total),
  };
}

/** Income / expense / net totals plus derived balance and savings rate. */
export function summarize(transactions = [], initialBalance = 0) {
  let income = 0;
  let expense = 0;

  for (const tx of transactions) {
    const amount = Number(tx.amount) || 0;
    if (tx.type === TX_TYPES.INCOME) income += amount;
    else expense += amount;
  }

  const net = income - expense;
  const balance = (Number(initialBalance) || 0) + net;
  const savingsRate = income > 0 ? (net / income) * 100 : 0;

  return {
    income,
    expense,
    net,
    balance,
    savingsRate,
    count: transactions.length,
    averageExpense: transactions.filter((t) => t.type === TX_TYPES.EXPENSE).length
      ? expense / transactions.filter((t) => t.type === TX_TYPES.EXPENSE).length
      : 0,
  };
}

/** Totals per category for a given transaction type, largest first. */
export function groupByCategory(transactions = [], categories = [], type = TX_TYPES.EXPENSE) {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const totals = new Map();

  for (const tx of transactions) {
    if (type && tx.type !== type) continue;
    const key = tx.category || 'uncategorised';
    totals.set(key, (totals.get(key) || 0) + (Number(tx.amount) || 0));
  }

  const sum = [...totals.values()].reduce((a, b) => a + b, 0);
  return [...totals.entries()]
    .map(([id, value]) => ({
      id,
      label: byId.get(id)?.name ?? 'Uncategorised',
      color: byId.get(id)?.color ?? '#adb5bd',
      value,
      share: sum > 0 ? (value / sum) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);
}

/** Income/expense totals for the last `months` months (oldest first). */
export function monthlyTotals(transactions = [], months = 6, anchor = todayISO()) {
  const anchorKey = monthKey(anchor);
  const keys = [];
  for (let i = months - 1; i >= 0; i -= 1) keys.push(shiftMonthKey(anchorKey, -i));

  const buckets = new Map(keys.map((k) => [k, { key: k, income: 0, expense: 0, net: 0 }]));

  for (const tx of transactions) {
    const key = monthKey(tx.date);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    const amount = Number(tx.amount) || 0;
    if (tx.type === TX_TYPES.INCOME) bucket.income += amount;
    else bucket.expense += amount;
    bucket.net = bucket.income - bucket.expense;
  }

  return keys.map((k) => buckets.get(k));
}

/** Daily net running balance across a range - used by the balance sparkline. */
export function balanceSeries(transactions = [], initialBalance = 0, months = 6) {
  const sorted = [...transactions].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const cutoffKey = shiftMonthKey(monthKey(todayISO()), -(months - 1));
  let running = Number(initialBalance) || 0;
  const points = [];

  for (const tx of sorted) {
    const amount = Number(tx.amount) || 0;
    running += tx.type === TX_TYPES.INCOME ? amount : -amount;
    if (monthKey(tx.date) >= cutoffKey) points.push({ date: tx.date, value: running });
  }
  return points;
}

/** Budget usage for a single month, including over-budget flags. */
export function budgetStatus(transactions = [], budgets = {}, categories = [], month = monthKey(todayISO())) {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const spentByCategory = new Map();

  for (const tx of transactions) {
    if (tx.type !== TX_TYPES.EXPENSE) continue;
    if (monthKey(tx.date) !== month) continue;
    spentByCategory.set(tx.category, (spentByCategory.get(tx.category) || 0) + (Number(tx.amount) || 0));
  }

  const rows = Object.entries(budgets)
    .filter(([, limit]) => Number(limit) > 0)
    .map(([categoryId, limit]) => {
      const spent = spentByCategory.get(categoryId) || 0;
      const amount = Number(limit) || 0;
      const percent = amount > 0 ? (spent / amount) * 100 : 0;
      return {
        categoryId,
        label: byId.get(categoryId)?.name ?? 'Unknown',
        color: byId.get(categoryId)?.color ?? '#6c757d',
        limit: amount,
        spent,
        remaining: amount - spent,
        percent,
        status: percent >= 100 ? 'over' : percent >= 80 ? 'warning' : 'ok',
      };
    })
    .sort((a, b) => b.percent - a.percent);

  const totalLimit = rows.reduce((sum, r) => sum + r.limit, 0);
  const totalSpent = rows.reduce((sum, r) => sum + r.spent, 0);

  return {
    rows,
    totalLimit,
    totalSpent,
    totalRemaining: totalLimit - totalSpent,
    percent: totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0,
    overCount: rows.filter((r) => r.status === 'over').length,
  };
}

/** Compares this month against last month for the dashboard deltas. */
export function monthOverMonth(transactions = [], anchor = todayISO()) {
  const thisKey = monthKey(anchor);
  const lastKey = shiftMonthKey(thisKey, -1);
  const pick = (key) => transactions.filter((tx) => monthKey(tx.date) === key);
  const current = summarize(pick(thisKey));
  const previous = summarize(pick(lastKey));

  const delta = (now, before) => {
    if (before === 0) return now === 0 ? 0 : 100;
    return ((now - before) / Math.abs(before)) * 100;
  };

  return {
    current,
    previous,
    incomeDelta: delta(current.income, previous.income),
    expenseDelta: delta(current.expense, previous.expense),
    netDelta: delta(current.net, previous.net),
  };
}

/** True when the transaction date is within the last `days` days. */
export function isRecent(dateStr, days = 7) {
  const date = parseISODate(dateStr);
  if (!date) return false;
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - (days - 1));
  return date >= cutoff;
}
