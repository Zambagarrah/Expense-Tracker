import { useMemo, useState } from 'react';
import { BILL_STATUS } from '../constants';
import { useTransactions } from '../hooks/useTransactions';
import { useToast } from '../hooks/useToast';
import { BillRow } from '../components/bills/BillRow';
import { BillFormModal } from '../components/bills/BillFormModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { billHistory, billTotals, billsForMonth } from '../utils/bills';
import { currentMonthKey, formatCurrency, formatPercent, monthLabel, shiftMonthKey } from '../utils/format';

export function BillsView() {
  const {
    bills = [],
    billRuns = {},
    settings,
    getCategory,
    payBill,
    unpayBill,
    skipBill,
    resetBill,
    setBillAmount,
    deleteBill,
  } = useTransactions();
  const toast = useToast();

  const [month, setMonth] = useState(currentMonthKey());
  const [editingBill, setEditingBill] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);

  const currency = settings.currency;
  const rows = useMemo(() => billsForMonth(bills, billRuns, month), [bills, billRuns, month]);
  const totals = useMemo(() => billTotals(rows), [rows]);
  const history = useMemo(() => billHistory(bills, billRuns, month, 4), [bills, billRuns, month]);

  const handleTogglePaid = (row) => {
    if (row.status === BILL_STATUS.PAID) {
      unpayBill(month, row.id);
      toast.info(`${row.name} marked unpaid — its entry was removed.`);
      return;
    }
    payBill(month, row.id);
    toast.success(`${row.name} paid · ${formatCurrency(row.amount, currency)} logged.`);
  };

  const openAdd = () => {
    setEditingBill(null);
    setShowForm(true);
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="h4 mb-1">Bills</h2>
          <p className="text-body-secondary small mb-0">
            Your recurring monthly list — tick each one off as you pay it.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <div className="btn-group" role="group" aria-label="Change month">
            <button
              type="button"
              className="btn btn-outline-secondary"
              aria-label="Previous month"
              onClick={() => setMonth(shiftMonthKey(month, -1))}
            >
              <i className="bi bi-chevron-left" aria-hidden="true" />
            </button>
            <span className="btn btn-outline-secondary disabled text-body fw-semibold" style={{ minWidth: 150 }}>
              {monthLabel(month, { month: 'long', year: 'numeric' })}
            </span>
            <button
              type="button"
              className="btn btn-outline-secondary"
              aria-label="Next month"
              onClick={() => setMonth(shiftMonthKey(month, 1))}
            >
              <i className="bi bi-chevron-right" aria-hidden="true" />
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <i className="bi bi-plus-lg me-1" aria-hidden="true" />
            Add bill
          </button>
        </div>
      </div>

      {bills.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body">
            <EmptyState
              icon="bi-receipt-cutoff"
              title="No recurring bills yet"
              description="Add the bills you pay every month — rent, internet, subscriptions — and this page becomes your monthly checklist. Ticking one off records the expense for you."
              action={
                <button type="button" className="btn btn-primary" onClick={openAdd}>
                  <i className="bi bi-plus-lg me-1" aria-hidden="true" />
                  Add your first bill
                </button>
              }
            />
          </div>
        </div>
      ) : (
        <div className="row g-3">
          <div className="col-12 col-xl-8">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-transparent d-flex flex-wrap justify-content-between align-items-center gap-2">
                <h3 className="h6 mb-0">
                  {monthLabel(month, { month: 'long', year: 'numeric' })} checklist
                </h3>
                <span className={`badge ${totals.settled ? 'text-bg-success' : 'text-bg-secondary'}`}>
                  {totals.paidCount} of {totals.dueCount} paid
                </span>
              </div>

              <div className="progress rounded-0" style={{ height: 4 }} role="presentation">
                <div
                  className={`progress-bar ${totals.settled ? 'bg-success' : 'bg-primary'}`}
                  style={{ width: `${Math.min(100, totals.percentPaid)}%` }}
                />
              </div>

              <ul className="list-group list-group-flush">
                {rows.map((row) => (
                  <BillRow
                    key={row.id}
                    row={row}
                    category={getCategory(row.category)}
                    currency={currency}
                    onTogglePaid={() => handleTogglePaid(row)}
                    onAmountChange={(amount) => {
                      setBillAmount(month, row.id, amount);
                      toast.success(`${row.name} set to ${formatCurrency(amount, currency)} for this month.`);
                    }}
                    onSkip={() => {
                      skipBill(month, row.id);
                      toast.info(`${row.name} skipped for ${monthLabel(month)}.`);
                    }}
                    onUnskip={() => {
                      resetBill(month, row.id);
                      toast.info(`${row.name} is back on the list.`);
                    }}
                    onEdit={() => {
                      setEditingBill(bills.find((bill) => bill.id === row.id) ?? null);
                      setShowForm(true);
                    }}
                    onDelete={() => setPendingDelete(row)}
                  />
                ))}
              </ul>

              <div className="card-footer bg-transparent">
                <div className="d-flex justify-content-between align-items-center">
                  <span className="text-body-secondary">Total for the month</span>
                  <span className="h5 mb-0">{formatCurrency(totals.billed, currency)}</span>
                </div>
                <div className="d-flex justify-content-between small mt-1">
                  <span className="text-body-secondary">Paid</span>
                  <span className="text-success fw-semibold">{formatCurrency(totals.paid, currency)}</span>
                </div>
                <div className="d-flex justify-content-between small">
                  <span className="text-body-secondary">Still to pay</span>
                  <span className={`fw-semibold ${totals.outstanding > 0 ? 'text-danger' : 'text-success'}`}>
                    {formatCurrency(totals.outstanding, currency)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-xl-4">
            <div className="card border-0 shadow-sm mb-3">
              <div className="card-header bg-transparent">
                <h3 className="h6 mb-0">This month at a glance</h3>
              </div>
              <div className="card-body">
                {totals.settled ? (
                  <div className="alert alert-success py-2 small mb-3">
                    <i className="bi bi-check-circle me-1" aria-hidden="true" />
                    Everything is paid. Nice.
                  </div>
                ) : (
                  <div className={`alert py-2 small mb-3 ${totals.overdueCount ? 'alert-danger' : 'alert-secondary'}`}>
                    <i
                      className={`bi ${totals.overdueCount ? 'bi-exclamation-triangle' : 'bi-hourglass-split'} me-1`}
                      aria-hidden="true"
                    />
                    {totals.dueCount - totals.paidCount} bill(s) left
                    {totals.overdueCount ? `, ${totals.overdueCount} overdue` : ''} ·{' '}
                    {formatCurrency(totals.outstanding, currency)}
                  </div>
                )}

                <div className="d-flex justify-content-between small">
                  <span className="text-body-secondary">Progress</span>
                  <span className="fw-semibold">{formatPercent(totals.percentPaid)}</span>
                </div>
                {totals.skippedCount ? (
                  <div className="d-flex justify-content-between small">
                    <span className="text-body-secondary">Skipped</span>
                    <span className="fw-semibold">{totals.skippedCount}</span>
                  </div>
                ) : null}
                <div className="d-flex justify-content-between small">
                  <span className="text-body-secondary">Bills tracked</span>
                  <span className="fw-semibold">{rows.length}</span>
                </div>
              </div>
            </div>

            <div className="card border-0 shadow-sm">
              <div className="card-header bg-transparent">
                <h3 className="h6 mb-0">Recent months</h3>
              </div>
              <ul className="list-group list-group-flush">
                {history.map((entry) => (
                  <li
                    key={entry.key}
                    className="list-group-item d-flex justify-content-between align-items-center"
                  >
                    <button
                      type="button"
                      className="btn btn-link p-0 text-decoration-none text-body"
                      onClick={() => setMonth(entry.key)}
                    >
                      {monthLabel(entry.key, { month: 'long', year: 'numeric' })}
                    </button>
                    <span className="text-end">
                      <span className="fw-semibold d-block">{formatCurrency(entry.billed, currency)}</span>
                      <span className="small text-body-secondary">
                        {entry.paidCount}/{entry.dueCount} paid
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <BillFormModal
        show={showForm}
        onHide={() => {
          setShowForm(false);
          setEditingBill(null);
        }}
        bill={editingBill}
        onSaved={(mode) => toast.success(mode === 'created' ? 'Bill added.' : 'Bill updated.')}
      />

      <ConfirmDialog
        show={Boolean(pendingDelete)}
        title="Delete bill"
        message={`Stop tracking “${pendingDelete?.name}”? Payments you already recorded stay in your transactions.`}
        confirmLabel="Delete"
        onConfirm={() => {
          deleteBill(pendingDelete.id);
          toast.success(`Removed “${pendingDelete.name}” from your bills.`);
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

export default BillsView;
