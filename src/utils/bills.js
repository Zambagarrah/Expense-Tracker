import { BILL_STATUS } from '../constants';
import { monthKey, monthRange, shiftMonthKey, todayISO } from './format';

/** The date a bill falls due within a given month, clamped to the month length. */
export function billDueDate(month, dueDay) {
  const { from, to } = monthRange(month);
  if (!from) return '';
  const lastDay = Number(to.slice(-2));
  const day = Math.min(Math.max(1, Number(dueDay) || 1), lastDay);
  return `${month}-${String(day).padStart(2, '0')}`;
}

/**
 * Builds the checklist for one month: every active bill, plus any inactive bill
 * that still has an entry recorded that month.
 */
export function billsForMonth(bills = [], billRuns = {}, month = monthKey(todayISO()), options = {}) {
  const { today = todayISO() } = options;
  const runs = billRuns[month] ?? {};

  return bills
    .filter((bill) => bill.active || runs[bill.id])
    .map((bill) => {
      const run = runs[bill.id];
      const amount = run?.amount ?? bill.amount;
      const status = run?.status ?? BILL_STATUS.DUE;
      const dueDate = billDueDate(month, bill.dueDay);

      return {
        ...bill,
        amount,
        baseAmount: bill.amount,
        status,
        dueDate,
        transactionId: run?.transactionId ?? null,
        // Only pending bills can be overdue, and only once the date has passed.
        overdue: status === BILL_STATUS.DUE && Boolean(dueDate) && dueDate < today,
        changedFromBase: run?.amount != null && run.amount !== bill.amount,
      };
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name));
}

/** Billed / paid / outstanding totals for a month's checklist. */
export function billTotals(rows = []) {
  let billed = 0;
  let paid = 0;
  let outstanding = 0;
  let paidCount = 0;
  let skippedCount = 0;

  for (const row of rows) {
    const amount = Number(row.amount) || 0;
    if (row.status === BILL_STATUS.SKIPPED) {
      skippedCount += 1;
      continue;
    }
    billed += amount;
    if (row.status === BILL_STATUS.PAID) {
      paid += amount;
      paidCount += 1;
    } else {
      outstanding += amount;
    }
  }

  const dueCount = rows.length - skippedCount;
  return {
    billed,
    paid,
    outstanding,
    paidCount,
    skippedCount,
    dueCount,
    total: rows.length,
    percentPaid: billed > 0 ? (paid / billed) * 100 : dueCount === 0 ? 100 : 0,
    settled: dueCount > 0 && paidCount === dueCount,
    overdueCount: rows.filter((row) => row.overdue).length,
  };
}

/**
 * Amounts to carry into a month from the previous one, so a bill that changed
 * price last month (e.g. an internet plan) keeps the newer figure.
 */
export function carryForwardAmounts(billRuns = {}, month) {
  const previous = billRuns[shiftMonthKey(month, -1)] ?? {};
  const amounts = {};
  for (const [billId, entry] of Object.entries(previous)) {
    if (entry?.amount != null) amounts[billId] = entry.amount;
  }
  return amounts;
}

/**
 * Per-month billed/paid history, oldest first. Months with nothing recorded are
 * left out so the list never invents totals for months that predate the bills.
 */
export function billHistory(bills = [], billRuns = {}, month, count = 6) {
  const months = [];
  for (let i = count - 1; i >= 0; i -= 1) months.push(shiftMonthKey(month, -i));

  return months
    .filter((key) => key === month || Object.keys(billRuns[key] ?? {}).length > 0)
    .map((key) => {
      const totals = billTotals(billsForMonth(bills, billRuns, key));
      return { key, ...totals };
    });
}
