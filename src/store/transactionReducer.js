import { BILL_STATUS, SCHEMA_VERSION, TX_TYPES } from '../constants';
import { createId, slugify } from '../utils/id';
import { createInitialState, sanitizeBill, sanitizeState, sanitizeTransaction } from '../utils/storage';
import { normalizeTransaction } from '../utils/validation';
import { billDueDate } from '../utils/bills';

export const ACTIONS = {
  ADD_TRANSACTION: 'transaction/add',
  ADD_MANY: 'transaction/addMany',
  UPDATE_TRANSACTION: 'transaction/update',
  DELETE_TRANSACTION: 'transaction/delete',
  DELETE_MANY: 'transaction/deleteMany',
  RESTORE_TRANSACTIONS: 'transaction/restore',
  ADD_CATEGORY: 'category/add',
  UPDATE_CATEGORY: 'category/update',
  DELETE_CATEGORY: 'category/delete',
  ADD_BILL: 'bill/add',
  UPDATE_BILL: 'bill/update',
  DELETE_BILL: 'bill/delete',
  SET_BILL_AMOUNT: 'bill/setAmount',
  PAY_BILL: 'bill/pay',
  UNPAY_BILL: 'bill/unpay',
  SKIP_BILL: 'bill/skip',
  RESET_BILL: 'bill/reset',
  SET_BUDGET: 'budget/set',
  REMOVE_BUDGET: 'budget/remove',
  UPDATE_SETTINGS: 'settings/update',
  SET_THEME: 'theme/set',
  TOGGLE_THEME: 'theme/toggle',
  REPLACE_STATE: 'state/replace',
  SYNC_STATE: 'state/sync',
  RESET_STATE: 'state/reset',
};

const FALLBACK_CATEGORY = { income: 'other-income', expense: 'other-expense' };

function withTimestamps(tx) {
  const now = new Date().toISOString();
  return { ...tx, createdAt: tx.createdAt ?? now, updatedAt: now };
}

/** Reads a bill's entry for a month, falling back to an unrecorded default. */
function runFor(state, month, billId) {
  return state.billRuns?.[month]?.[billId] ?? null;
}

/** Writes (or clears) a bill's entry for a month without mutating state. */
function withRun(state, month, billId, entry) {
  const monthRuns = { ...(state.billRuns?.[month] ?? {}) };

  if (entry === null) delete monthRuns[billId];
  else monthRuns[billId] = { ...entry, updatedAt: new Date().toISOString() };

  const billRuns = { ...state.billRuns };
  if (Object.keys(monthRuns).length) billRuns[month] = monthRuns;
  else delete billRuns[month];

  return { ...state, billRuns };
}

/**
 * Un-ticks any bill whose payment transaction was deleted straight from the
 * ledger, so the checklist can never claim a bill is paid without an entry.
 */
function detachRuns(state, removedIds) {
  const ids = new Set(removedIds);
  let touched = false;
  const billRuns = {};

  for (const [month, entries] of Object.entries(state.billRuns ?? {})) {
    const next = {};
    for (const [billId, entry] of Object.entries(entries)) {
      if (entry?.transactionId && ids.has(entry.transactionId)) {
        touched = true;
        next[billId] = { ...entry, status: BILL_STATUS.DUE, transactionId: null };
      } else {
        next[billId] = entry;
      }
    }
    billRuns[month] = next;
  }
  return touched ? { ...state, billRuns } : state;
}

/** Re-links restored transactions back to the bill they paid. */
function reattachRuns(state, restored) {
  let next = state;
  for (const tx of restored) {
    if (!tx.billId || !tx.billMonth) continue;
    const existing = next.billRuns?.[tx.billMonth]?.[tx.billId];
    next = withRun(next, tx.billMonth, tx.billId, {
      status: BILL_STATUS.PAID,
      amount: existing?.amount ?? tx.amount,
      transactionId: tx.id,
    });
  }
  return next;
}

export function transactionReducer(state, action) {
  switch (action.type) {
    case ACTIONS.ADD_TRANSACTION: {
      const tx = withTimestamps({
        id: createId('tx'),
        ...normalizeTransaction(action.payload),
      });
      return { ...state, transactions: [tx, ...state.transactions] };
    }

    case ACTIONS.ADD_MANY: {
      const incoming = (action.payload ?? [])
        .map((raw) => sanitizeTransaction({ ...raw, id: undefined }, state.categories))
        .filter((tx) => tx.amount > 0);
      if (!incoming.length) return state;

      // Auto-create any categories referenced by the imported rows.
      const known = new Set(state.categories.map((c) => c.id));
      const created = [];
      for (const tx of incoming) {
        if (!known.has(tx.category)) {
          known.add(tx.category);
          created.push({
            id: tx.category,
            name: tx.category.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
            type: tx.type,
            color: '#6c757d',
            icon: 'bi-tag',
          });
        }
      }

      return {
        ...state,
        categories: created.length ? [...state.categories, ...created] : state.categories,
        transactions: [...incoming, ...state.transactions],
      };
    }

    case ACTIONS.UPDATE_TRANSACTION: {
      const { id, changes } = action.payload;
      return {
        ...state,
        transactions: state.transactions.map((tx) =>
          tx.id === id ? withTimestamps({ ...tx, ...normalizeTransaction({ ...tx, ...changes }) }) : tx,
        ),
      };
    }

    case ACTIONS.DELETE_TRANSACTION: {
      const next = detachRuns(state, [action.payload]);
      return { ...next, transactions: next.transactions.filter((tx) => tx.id !== action.payload) };
    }

    case ACTIONS.DELETE_MANY: {
      const ids = new Set(action.payload ?? []);
      const next = detachRuns(state, ids);
      return { ...next, transactions: next.transactions.filter((tx) => !ids.has(tx.id)) };
    }

    case ACTIONS.RESTORE_TRANSACTIONS: {
      const restored = (action.payload ?? []).filter(
        (tx) => !state.transactions.some((existing) => existing.id === tx.id),
      );
      if (!restored.length) return state;
      const next = reattachRuns(state, restored);
      return { ...next, transactions: [...restored, ...next.transactions] };
    }

    case ACTIONS.ADD_CATEGORY: {
      const { name, type, color, icon } = action.payload;
      const id = slugify(name);
      if (state.categories.some((c) => c.id === id)) return state;
      return {
        ...state,
        categories: [
          ...state.categories,
          { id, name: String(name).trim(), type, color: color || '#6c757d', icon: icon || 'bi-tag' },
        ],
      };
    }

    case ACTIONS.UPDATE_CATEGORY: {
      const { id, changes } = action.payload;
      return {
        ...state,
        categories: state.categories.map((c) => (c.id === id ? { ...c, ...changes, id: c.id } : c)),
      };
    }

    case ACTIONS.DELETE_CATEGORY: {
      const id = action.payload;
      const category = state.categories.find((c) => c.id === id);
      if (!category) return state;
      const fallback = FALLBACK_CATEGORY[category.type] ?? 'other-expense';
      if (id === fallback) return state; // never delete the catch-all buckets

      const { [id]: _removed, ...budgets } = state.budgets;
      return {
        ...state,
        categories: state.categories.filter((c) => c.id !== id),
        // Orphaned transactions fall back to the catch-all category instead of vanishing.
        transactions: state.transactions.map((tx) =>
          tx.category === id ? { ...tx, category: fallback, updatedAt: new Date().toISOString() } : tx,
        ),
        budgets,
      };
    }

    case ACTIONS.ADD_BILL: {
      const bill = sanitizeBill({ ...action.payload, id: undefined }, state.categories);
      return { ...state, bills: [...state.bills, bill] };
    }

    case ACTIONS.UPDATE_BILL: {
      const { id, changes } = action.payload;
      return {
        ...state,
        bills: state.bills.map((bill) =>
          bill.id === id ? sanitizeBill({ ...bill, ...changes, id: bill.id }, state.categories) : bill,
        ),
      };
    }

    case ACTIONS.DELETE_BILL: {
      const id = action.payload;
      // Past payments stay in the ledger; only the schedule is removed.
      const billRuns = Object.fromEntries(
        Object.entries(state.billRuns)
          .map(([month, entries]) => {
            const { [id]: _dropped, ...rest } = entries;
            return [month, rest];
          })
          .filter(([, entries]) => Object.keys(entries).length > 0),
      );
      return { ...state, bills: state.bills.filter((bill) => bill.id !== id), billRuns };
    }

    case ACTIONS.SET_BILL_AMOUNT: {
      const { month, billId, amount } = action.payload;
      const value = Math.abs(Number(amount) || 0);
      const run = runFor(state, month, billId);
      const next = withRun(state, month, billId, {
        status: run?.status ?? BILL_STATUS.DUE,
        amount: value,
        transactionId: run?.transactionId ?? null,
      });

      // A paid bill keeps its ledger entry in step with the corrected amount.
      if (run?.status === BILL_STATUS.PAID && run.transactionId) {
        return {
          ...next,
          transactions: next.transactions.map((tx) =>
            tx.id === run.transactionId ? { ...tx, amount: value, updatedAt: new Date().toISOString() } : tx,
          ),
        };
      }
      return next;
    }

    case ACTIONS.PAY_BILL: {
      const { month, billId, date } = action.payload;
      const bill = state.bills.find((b) => b.id === billId);
      if (!bill) return state;

      const run = runFor(state, month, billId);
      if (run?.status === BILL_STATUS.PAID) return state;

      const amount = run?.amount ?? bill.amount;
      const transaction = {
        id: createId('tx'),
        type: TX_TYPES.EXPENSE,
        amount: Math.abs(Number(amount) || 0),
        description: bill.name,
        category: bill.category,
        date: date || billDueDate(month, bill.dueDay),
        note: bill.note,
        billId,
        billMonth: month,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const next = withRun(state, month, billId, {
        status: BILL_STATUS.PAID,
        amount,
        transactionId: transaction.id,
      });
      return { ...next, transactions: [transaction, ...next.transactions] };
    }

    case ACTIONS.UNPAY_BILL: {
      const { month, billId } = action.payload;
      const run = runFor(state, month, billId);
      if (!run) return state;

      const next = withRun(state, month, billId, {
        status: BILL_STATUS.DUE,
        amount: run.amount,
        transactionId: null,
      });
      // Reversing a payment also removes the transaction it created.
      return {
        ...next,
        transactions: next.transactions.filter((tx) => tx.id !== run.transactionId),
      };
    }

    case ACTIONS.SKIP_BILL: {
      const { month, billId } = action.payload;
      const run = runFor(state, month, billId);
      const next = withRun(state, month, billId, {
        status: BILL_STATUS.SKIPPED,
        amount: run?.amount ?? null,
        transactionId: null,
      });
      return {
        ...next,
        transactions: run?.transactionId
          ? next.transactions.filter((tx) => tx.id !== run.transactionId)
          : next.transactions,
      };
    }

    case ACTIONS.RESET_BILL: {
      const { month, billId } = action.payload;
      const run = runFor(state, month, billId);
      const next = withRun(state, month, billId, null);
      return {
        ...next,
        transactions: run?.transactionId
          ? next.transactions.filter((tx) => tx.id !== run.transactionId)
          : next.transactions,
      };
    }

    case ACTIONS.SET_BUDGET: {
      const { categoryId, amount } = action.payload;
      const value = Number(amount);
      if (!Number.isFinite(value) || value <= 0) {
        const { [categoryId]: _dropped, ...rest } = state.budgets;
        return { ...state, budgets: rest };
      }
      return { ...state, budgets: { ...state.budgets, [categoryId]: value } };
    }

    case ACTIONS.REMOVE_BUDGET: {
      const { [action.payload]: _dropped, ...rest } = state.budgets;
      return { ...state, budgets: rest };
    }

    case ACTIONS.UPDATE_SETTINGS:
      return { ...state, settings: { ...state.settings, ...action.payload } };

    case ACTIONS.SET_THEME:
      return { ...state, theme: action.payload === 'dark' ? 'dark' : 'light' };

    case ACTIONS.TOGGLE_THEME:
      return { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };

    case ACTIONS.REPLACE_STATE:
      return { ...sanitizeState(action.payload), theme: state.theme, version: SCHEMA_VERSION };

    // Adopts another tab's state wholesale, theme included, so both tabs settle
    // on identical data.
    case ACTIONS.SYNC_STATE:
      return sanitizeState(action.payload);

    case ACTIONS.RESET_STATE:
      return { ...createInitialState(), theme: state.theme };

    default:
      return state;
  }
}
