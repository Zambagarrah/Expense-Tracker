import { useMemo, useState } from 'react';
import { useTransactions } from '../hooks/useTransactions';
import { useAccentColor } from '../hooks/useAccentColor';
import { useToast } from '../hooks/useToast';
import { BudgetProgress } from '../components/budgets/BudgetProgress';
import { EmptyState } from '../components/ui/EmptyState';
import { budgetStatus, groupByCategory } from '../utils/analytics';
import { currentMonthKey, formatCurrency, formatPercent, monthLabel, monthRange, shiftMonthKey } from '../utils/format';
import { TX_TYPES } from '../constants';
import { validateAmountField } from '../utils/validation';

export function BudgetsView() {
  const { transactions, categories, budgets, settings, setBudget, removeBudget } = useTransactions();
  const accent = useAccentColor();
  const toast = useToast();

  const [month, setMonth] = useState(currentMonthKey());
  const [draft, setDraft] = useState({ categoryId: '', amount: '' });
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);

  const currency = settings.currency;
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === TX_TYPES.EXPENSE),
    [categories],
  );

  const status = useMemo(
    () => budgetStatus(transactions, budgets, categories, month),
    [transactions, budgets, categories, month],
  );

  const { from, to } = monthRange(month);
  const monthExpenses = useMemo(
    () => transactions.filter((tx) => tx.type === TX_TYPES.EXPENSE && tx.date >= from && tx.date <= to),
    [transactions, from, to],
  );

  const unbudgeted = useMemo(
    () => groupByCategory(monthExpenses, categories, TX_TYPES.EXPENSE).filter((row) => !budgets[row.id]),
    [monthExpenses, categories, budgets],
  );

  const availableCategories = expenseCategories.filter((c) => !budgets[c.id]);

  const handleAddBudget = (event) => {
    event.preventDefault();
    if (!draft.categoryId) {
      setError('Choose a category.');
      return;
    }
    const amountError = validateAmountField(draft.amount, { allowZero: false });
    if (amountError) {
      setError(amountError);
      return;
    }
    setBudget(draft.categoryId, Number(draft.amount));
    toast.success(`Budget set for ${categories.find((c) => c.id === draft.categoryId)?.name}.`);
    setDraft({ categoryId: '', amount: '' });
    setError('');
  };

  const handleInlineSave = (event, row) => {
    event.preventDefault();
    const amountError = validateAmountField(editing.value, { allowZero: true });
    if (amountError) {
      setEditing((current) => ({ ...current, error: amountError }));
      return;
    }
    setBudget(row.categoryId, Number(editing.value));
    toast.success(Number(editing.value) > 0 ? `Updated the ${row.label} budget.` : `Removed the ${row.label} budget.`);
    setEditing(null);
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="h4 mb-1">Budgets</h2>
          <p className="text-body-secondary small mb-0">Monthly spending limits per category.</p>
        </div>
        <div className="btn-group" role="group" aria-label="Change month">
          <button
            type="button"
            className="btn btn-outline-secondary"
            aria-label="Previous month"
            title="Previous month"
            onClick={() => setMonth(shiftMonthKey(month, -1))}
          >
            <i className="bi bi-chevron-left" aria-hidden="true" />
          </button>
          <span className="btn btn-outline-secondary disabled text-body fw-semibold" style={{ minWidth: 140 }}>
            {monthLabel(month, { month: 'long', year: 'numeric' })}
          </span>
          <button
            type="button"
            className="btn btn-outline-secondary"
            aria-label="Next month"
            title="Next month"
            onClick={() => setMonth(shiftMonthKey(month, 1))}
            disabled={month >= currentMonthKey()}
          >
            <i className="bi bi-chevron-right" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-lg-7">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-transparent d-flex justify-content-between align-items-center">
              <h3 className="h6 mb-0">Tracked budgets</h3>
              {status.rows.length ? (
                <span className={`badge ${status.percent >= 100 ? 'text-bg-danger' : 'text-bg-secondary'}`}>
                  {formatPercent(status.percent)} of total
                </span>
              ) : null}
            </div>
            <div className="card-body">
              {status.rows.length ? (
                <>
                  {status.rows.map((row) => (
                    <BudgetProgress
                      key={row.categoryId}
                      row={row}
                      currency={currency}
                      onEdit={editing?.categoryId === row.categoryId ? null : () => setEditing({ categoryId: row.categoryId, value: String(row.limit), error: '' })}
                      onRemove={() => {
                        removeBudget(row.categoryId);
                        setEditing(null);
                        toast.info(`Removed the ${row.label} budget.`);
                      }}
                    >
                      {editing?.categoryId === row.categoryId ? (
                        <form className="d-flex flex-wrap gap-2 mt-2" onSubmit={(event) => handleInlineSave(event, row)}>
                          <div className="input-group input-group-sm" style={{ maxWidth: 260 }}>
                            <span className="input-group-text">{currency}</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className={`form-control ${editing.error ? 'is-invalid' : ''}`}
                              value={editing.value}
                              aria-label={`New monthly limit for ${row.label}`}
                              onChange={(event) =>
                                setEditing((current) => ({ ...current, value: event.target.value, error: '' }))
                              }
                              autoFocus
                            />
                          </div>
                          <button type="submit" className="btn btn-sm btn-primary">
                            Save
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => setEditing(null)}
                          >
                            Cancel
                          </button>
                          {editing.error ? <div className="w-100 text-danger small">{editing.error}</div> : null}
                        </form>
                      ) : null}
                    </BudgetProgress>
                  ))}
                  <hr />
                  <div className="d-flex justify-content-between small">
                    <span className="text-body-secondary">Total budgeted</span>
                    <strong>{formatCurrency(status.totalLimit, currency)}</strong>
                  </div>
                  <div className="d-flex justify-content-between small">
                    <span className="text-body-secondary">Total spent</span>
                    <strong className={status.totalSpent > status.totalLimit ? 'text-danger' : ''}>
                      {formatCurrency(status.totalSpent, currency)}
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between small">
                    <span className="text-body-secondary">Remaining</span>
                    <strong className={status.totalRemaining < 0 ? 'text-danger' : 'text-success'}>
                      {formatCurrency(status.totalRemaining, currency)}
                    </strong>
                  </div>
                </>
              ) : (
                <EmptyState
                  compact
                  icon="bi-bullseye"
                  title="No budgets yet"
                  description="Add a monthly limit for a category to start tracking."
                />
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="card border-0 shadow-sm mb-3">
            <div className="card-header bg-transparent">
              <h3 className="h6 mb-0">Add a budget</h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleAddBudget} noValidate>
                <div className="mb-2">
                  <label className="form-label small mb-1" htmlFor="budget-category">
                    Category
                  </label>
                  <select
                    id="budget-category"
                    className="form-select"
                    value={draft.categoryId}
                    onChange={(event) => {
                      setDraft((current) => ({ ...current, categoryId: event.target.value }));
                      setError('');
                    }}
                  >
                    <option value="">Select a category…</option>
                    {availableCategories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-2">
                  <label className="form-label small mb-1" htmlFor="budget-amount">
                    Monthly limit ({currency})
                  </label>
                  <input
                    id="budget-amount"
                    type="number"
                    min="0"
                    step="0.01"
                    className={`form-control ${error ? 'is-invalid' : ''}`}
                    value={draft.amount}
                    onChange={(event) => {
                      setDraft((current) => ({ ...current, amount: event.target.value }));
                      setError('');
                    }}
                    placeholder="0.00"
                  />
                  {error ? <div className="invalid-feedback d-block">{error}</div> : null}
                </div>

                <button type="submit" className="btn btn-primary w-100" disabled={!availableCategories.length}>
                  <i className="bi bi-plus-lg me-1" aria-hidden="true" />
                  Set budget
                </button>
                {!availableCategories.length ? (
                  <p className="small text-body-secondary mt-2 mb-0">Every expense category already has a budget.</p>
                ) : null}
              </form>
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-header bg-transparent">
              <h3 className="h6 mb-0">Unbudgeted spending</h3>
            </div>
            <div className="card-body">
              {unbudgeted.length ? (
                <ul className="list-unstyled mb-0">
                  {unbudgeted.map((row) => (
                    <li key={row.id} className="d-flex justify-content-between align-items-center py-1">
                      <span className="d-inline-flex align-items-center gap-2 text-truncate">
                        <span
                          aria-hidden="true"
                          className="rounded-circle"
                          style={{ width: 10, height: 10, background: accent(row.color) }}
                        />
                        <span className="text-truncate">{row.label}</span>
                      </span>
                      <span className="d-flex align-items-center gap-2">
                        <span className="small fw-semibold">{formatCurrency(row.value, currency)}</span>
                        <button
                          type="button"
                          className="btn btn-sm btn-link p-0 text-decoration-none"
                          onClick={() => setDraft({ categoryId: row.id, amount: String(Math.ceil(row.value)) })}
                        >
                          Budget it
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="small text-body-secondary mb-0">
                  Every category with spending this month has a budget. Nice work.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BudgetsView;
