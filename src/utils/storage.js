import { ACCOUNTS_KEY, BILL_STATUS, DEFAULT_CATEGORIES, SCHEMA_VERSION, SESSION_KEY, STORAGE_KEY, TX_TYPES } from '../constants';
import { createId, slugify } from './id';
import { todayISO } from './format';

export const DEFAULT_SETTINGS = {
  currency: 'KES',
  initialBalance: 0,
  pageSize: 10,
  monthlyIncomeGoal: 0,
};

export function createInitialState() {
  return {
    version: SCHEMA_VERSION,
    transactions: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    budgets: {},
    bills: [],
    billRuns: {},
    settings: { ...DEFAULT_SETTINGS },
    theme: prefersDark() ? 'dark' : 'light',
  };
}

function prefersDark() {
  try {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  } catch {
    return false;
  }
}

export function safeGetItem(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeRemoveItem(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* storage unavailable - ignore */
  }
}

/** Coerces any stored/imported record into a valid transaction. */
export function sanitizeTransaction(raw = {}, categories = DEFAULT_CATEGORIES) {
  const rawType = String(raw.type ?? '').toLowerCase();
  const type = rawType.startsWith('inc') ? TX_TYPES.INCOME : TX_TYPES.EXPENSE;
  const amount = Math.abs(Number(raw.amount) || 0);

  let category = String(raw.category ?? '').trim();
  if (category) {
    const match = categories.find(
      (c) => c.id === category || c.name.toLowerCase() === category.toLowerCase(),
    );
    category = match ? match.id : slugify(category);
  } else {
    category = type === TX_TYPES.INCOME ? 'other-income' : 'other-expense';
  }

  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.date ?? '')) ? raw.date : todayISO();

  const tx = {
    id: raw.id ? String(raw.id) : createId('tx'),
    type,
    amount,
    description: String(raw.description ?? raw.name ?? 'Untitled').trim() || 'Untitled',
    category,
    date,
    note: String(raw.note ?? '').trim(),
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? raw.createdAt ?? new Date().toISOString(),
  };

  // Preserve the link back to a recurring bill, when there is one.
  if (raw.billId) {
    tx.billId = String(raw.billId);
    if (/^\d{4}-\d{2}$/.test(String(raw.billMonth ?? ''))) tx.billMonth = String(raw.billMonth);
  }
  return tx;
}

/** Coerces a stored/imported record into a valid recurring bill. */
export function sanitizeBill(raw = {}, categories = DEFAULT_CATEGORIES) {
  const name = String(raw.name ?? '').trim() || 'Untitled bill';
  const known = categories.some((c) => c.id === raw.category);
  const dueDay = Number(raw.dueDay);

  return {
    id: raw.id ? String(raw.id) : createId('bill'),
    name,
    category: known ? raw.category : 'other-expense',
    amount: Math.abs(Number(raw.amount) || 0),
    dueDay: Number.isFinite(dueDay) ? Math.min(28, Math.max(1, Math.round(dueDay))) : 1,
    active: raw.active !== false,
    note: String(raw.note ?? '').trim(),
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

/** Keeps only well-formed per-month bill entries for known bills. */
export function sanitizeBillRuns(raw, billIds) {
  const runs = {};
  if (!raw || typeof raw !== 'object') return runs;

  for (const [month, entries] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}$/.test(month) || !entries || typeof entries !== 'object') continue;
    const cleaned = {};

    for (const [billId, entry] of Object.entries(entries)) {
      if (!billIds.has(billId) || !entry || typeof entry !== 'object') continue;
      const status = [BILL_STATUS.PAID, BILL_STATUS.SKIPPED].includes(entry.status)
        ? entry.status
        : BILL_STATUS.DUE;
      // A null amount means "use the bill's usual amount" - it must not become 0.
      const hasAmount = entry.amount !== null && entry.amount !== undefined && entry.amount !== '';
      const amount = hasAmount ? Number(entry.amount) : null;
      cleaned[billId] = {
        status,
        amount: amount !== null && Number.isFinite(amount) && amount >= 0 ? amount : null,
        transactionId: entry.transactionId ? String(entry.transactionId) : null,
        updatedAt: entry.updatedAt ?? new Date().toISOString(),
      };
    }
    if (Object.keys(cleaned).length) runs[month] = cleaned;
  }
  return runs;
}

export function sanitizeCategory(raw = {}) {
  const name = String(raw.name ?? '').trim() || 'Unnamed';
  const type = raw.type === TX_TYPES.INCOME ? TX_TYPES.INCOME : TX_TYPES.EXPENSE;
  return {
    id: raw.id ? String(raw.id) : slugify(name),
    name,
    type,
    color: /^#[0-9a-f]{6}$/i.test(String(raw.color)) ? raw.color : '#6c757d',
    icon: String(raw.icon ?? 'bi-tag'),
  };
}

/** Merges any partial/untrusted payload into a complete, valid state object. */
export function sanitizeState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;

  const categories = Array.isArray(raw.categories) && raw.categories.length
    ? raw.categories.map(sanitizeCategory)
    : base.categories;

  const knownIds = new Set(categories.map((c) => c.id));
  const transactions = Array.isArray(raw.transactions)
    ? raw.transactions.map((tx) => sanitizeTransaction(tx, categories))
    : [];

  // Any category referenced by a transaction but missing gets auto-created.
  for (const tx of transactions) {
    if (!knownIds.has(tx.category)) {
      knownIds.add(tx.category);
      categories.push(
        sanitizeCategory({
          id: tx.category,
          name: tx.category.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
          type: tx.type,
        }),
      );
    }
  }

  const budgets = {};
  if (raw.budgets && typeof raw.budgets === 'object') {
    for (const [key, value] of Object.entries(raw.budgets)) {
      const amount = Number(value);
      if (Number.isFinite(amount) && amount > 0 && knownIds.has(key)) budgets[key] = amount;
    }
  }

  const bills = Array.isArray(raw.bills) ? raw.bills.map((bill) => sanitizeBill(bill, categories)) : [];
  const billRuns = sanitizeBillRuns(raw.billRuns, new Set(bills.map((b) => b.id)));

  return {
    version: SCHEMA_VERSION,
    transactions,
    categories,
    budgets,
    bills,
    billRuns,
    settings: {
      ...base.settings,
      ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}),
      initialBalance: Number(raw.settings?.initialBalance) || 0,
      pageSize: Number(raw.settings?.pageSize) || base.settings.pageSize,
      monthlyIncomeGoal: Number(raw.settings?.monthlyIncomeGoal) || 0,
      currency: String(raw.settings?.currency || base.settings.currency).toUpperCase(),
    },
    theme: raw.theme === 'dark' ? 'dark' : raw.theme === 'light' ? 'light' : base.theme,
  };
}

function safeGetKeys() {
  try {
    const keys = [];
    for (let i = 0; i < window.localStorage.length; i += 1) keys.push(window.localStorage.key(i));
    return keys.filter(Boolean);
  } catch {
    return [];
  }
}

function hasData(parsed) {
  return Boolean(parsed?.transactions?.length || parsed?.bills?.length);
}

/**
 * Finds books saved in this browser by the previous, local-only version of the
 * app. Returns the first non-empty copy, or null. Read-only: nothing is removed
 * here - the caller removes it only after the server has confirmed the save.
 */
export function readLegacyLocalState() {
  const candidates = [STORAGE_KEY, ...safeGetKeys().filter((key) => key.startsWith(`${STORAGE_KEY}.`))];

  for (const key of candidates) {
    const raw = safeGetItem(key);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (hasData(parsed)) return { key, state: sanitizeState(parsed) };
    } catch {
      /* unreadable copy - try the next one */
    }
  }
  return null;
}

/** Removes a migrated local copy, plus the old local password store. */
export function forgetLegacyLocalData(key) {
  safeRemoveItem(key);
  safeRemoveItem(ACCOUNTS_KEY);
  safeRemoveItem(SESSION_KEY);
}
