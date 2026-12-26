import { useMemo, useState } from 'react';
import { useTransactions } from '../hooks/useTransactions';
import { StatCard } from '../components/dashboard/StatCard';
import { RecentTransactions } from '../components/dashboard/RecentTransactions';
import { DonutChart } from '../components/charts/DonutChart';
import { TrendChart } from '../components/charts/TrendChart';
import { BudgetProgress } from '../components/budgets/BudgetProgress';
import { TransactionFormModal } from '../components/transactions/TransactionFormModal';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../hooks/useToast';
import { budgetStatus, groupByCategory, monthOverMonth, monthlyTotals, summarize } from '../utils/analytics';
import { billTotals, billsForMonth } from '../utils/bills';
import { currentMonthKey, formatCurrency, formatPercent, monthLabel, monthKey } from '../utils/format';
import { TX_TYPES } from '../constants';

export function DashboardView({ onNavigate }) {
  const {
    transactions,
    categories,
    budgets,
    bills = [],
    billRuns = {},
    settings,
    getCategory,
  } = useTransactions();
  const toast = useToast();
  const [showForm, setShowForm] = useState(false);

  const thisMonthKey = currentMonthKey();
  const monthTransactions = useMemo(
    () => transactions.filter((tx) => monthKey(tx.date) === thisMonthKey),
    [transactions, thisMonthKey],
  );

  const allTime = useMemo(
    () => summarize(transactions, settings.initialBalance),
    [transactions, settings.initialBalance],
  );
  const comparison = useMemo(() => monthOverMonth(transactions), [transactions]);
  const expenseByCategory = useMemo(
    () => groupByCategory(monthTransactions, categories, TX_TYPES.EXPENSE),
    [monthTransactions, categories],
  );
  const trend = useMemo(() => monthlyTotals(transactions, 6), [transactions]);
  const budgetSnapshot = useMemo(
    () => budgetStatus(transactions, budgets, categories, thisMonthKey),
    [transactions, budgets, categories, thisMonthKey],
  );
  const billSummary = useMemo(
    () => billTotals(billsForMonth(bills, billRuns, thisMonthKey)),
    [bills, billRuns, thisMonthKey],
  );
  const recent = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt).localeCompare(String(a.createdAt)))
        .slice(0, 6),
    [transactions],
  );

  const currency = settings.currency;
  const monthTotals = comparison.current;

  if (!transactions.length) {
    return (
      <>
        <div className="card border-0 shadow-sm">
          <div className="card-body">
            <EmptyState
              icon="bi-piggy-bank"
              title="Welcome to your expense tracker"
              description="Record your first income or expense and your dashboard will come to life with charts, budgets and reports."
              action={
                <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
                  <i className="bi bi-plus-lg me-1" aria-hidden="true" />
                  Add your first transaction
                </button>
              }
            />
          </div>
        </div>
        <TransactionFormModal
          show={showForm}
          onHide={() => setShowForm(false)}
          onSaved={() => toast.success('Transaction added.')}
        />
      </>
    );
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="h4 mb-1">Dashboard</h2>
          <p className="text-body-secondary small mb-0">
            {monthLabel(thisMonthKey, { month: 'long', year: 'numeric' })} overview
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
          <i className="bi bi-plus-lg me-1" aria-hidden="true" />
          Quick add
        </button>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Current balance"
            value={formatCurrency(allTime.balance, currency)}
            icon="bi-wallet2"
            tone={allTime.balance >= 0 ? 'primary' : 'danger'}
            hint={`Opening balance ${formatCurrency(settings.initialBalance, currency)}`}
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Income this month"
            value={formatCurrency(monthTotals.income, currency)}
            icon="bi-arrow-down-circle"
            tone="success"
            delta={comparison.incomeDelta}
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Spent this month"
            value={formatCurrency(monthTotals.expense, currency)}
            icon="bi-arrow-up-circle"
            tone="danger"
            delta={comparison.expenseDelta}
            invertDelta
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Savings rate"
            value={formatPercent(monthTotals.savingsRate)}
            icon="bi-graph-up-arrow"
            tone={monthTotals.savingsRate >= 0 ? 'info' : 'warning'}
            hint={`Net ${formatCurrency(monthTotals.net, currency)} this month`}
          />
        </div>
      </div>

      {billSummary.total > 0 ? (
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div className="d-flex align-items-center gap-3">
              <span
                className={`d-inline-flex align-items-center justify-content-center rounded-3 ${
                  billSummary.settled ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'
                }`}
                style={{ width: 44, height: 44 }}
                aria-hidden="true"
              >
                <i className="bi bi-receipt-cutoff fs-5" />
              </span>
              <div>
                <p className="mb-0 fw-semibold">
                  {billSummary.settled
                    ? 'All bills paid this month'
                    : `${billSummary.dueCount - billSummary.paidCount} bill(s) left to pay`}
                </p>
                <p className="small text-body-secondary mb-0">
                  {billSummary.paidCount} of {billSummary.dueCount} ticked off ·{' '}
                  {formatCurrency(billSummary.paid, currency)} paid
                  {billSummary.outstanding > 0
                    ? ` · ${formatCurrency(billSummary.outstanding, currency)} outstanding`
                    : ''}
                  {billSummary.overdueCount ? ` · ${billSummary.overdueCount} overdue` : ''}
                </p>
              </div>
            </div>
            <button type="button" className="btn btn-outline-primary" onClick={() => onNavigate?.('bills')}>
              Open checklist
            </button>
          </div>
          <div className="progress rounded-0 rounded-bottom" style={{ height: 4 }} role="presentation">
            <div
              className={`progress-bar ${billSummary.settled ? 'bg-success' : 'bg-primary'}`}
              style={{ width: `${Math.min(100, billSummary.percentPaid)}%` }}
            />
          </div>
        </div>
      ) : null}

      <div className="row g-3 mb-3">
        <div className="col-12 col-xl-7">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-transparent">
              <h3 className="h6 mb-0">Income vs expenses (6 months)</h3>
            </div>
            <div className="card-body">
              <TrendChart
                data={trend}
                formatValue={(value) => formatCurrency(value, currency, { compact: true })}
                labelFor={(d) => monthLabel(d.key)}
              />
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-5">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-transparent">
              <h3 className="h6 mb-0">Spending by category</h3>
            </div>
            <div className="card-body">
              {expenseByCategory.length ? (
                <DonutChart
                  data={expenseByCategory}
                  formatValue={(value) => formatCurrency(value, currency, { compact: true })}
                  centerLabel="This month"
                />
              ) : (
                <EmptyState
                  compact
                  icon="bi-pie-chart"
                  title="No expenses this month"
                  description="Spending will be broken down here as you log expenses."
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-xl-7">
          <RecentTransactions
            transactions={recent}
            getCategory={getCategory}
            currency={currency}
            onViewAll={() => onNavigate?.('transactions')}
          />
        </div>

        <div className="col-12 col-xl-5">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-transparent d-flex align-items-center justify-content-between">
              <h3 className="h6 mb-0">Budget health</h3>
              <button
                type="button"
                className="btn btn-sm btn-link text-decoration-none p-0"
                onClick={() => onNavigate?.('budgets')}
              >
                Manage
              </button>
            </div>
            <div className="card-body">
              {budgetSnapshot.rows.length ? (
                <>
                  {budgetSnapshot.overCount > 0 ? (
                    <div className="alert alert-danger py-2 small">
                      <i className="bi bi-exclamation-triangle me-1" aria-hidden="true" />
                      {budgetSnapshot.overCount} budget{budgetSnapshot.overCount > 1 ? 's are' : ' is'} over the limit.
                    </div>
                  ) : null}
                  {budgetSnapshot.rows.slice(0, 4).map((row) => (
                    <BudgetProgress key={row.categoryId} row={row} currency={currency} />
                  ))}
                  <p className="small text-body-secondary mb-0">
                    Total: {formatCurrency(budgetSnapshot.totalSpent, currency)} of{' '}
                    {formatCurrency(budgetSnapshot.totalLimit, currency)} ({formatPercent(budgetSnapshot.percent)})
                  </p>
                </>
              ) : (
                <EmptyState
                  compact
                  icon="bi-bullseye"
                  title="No budgets set"
                  description="Set monthly limits to keep spending on track."
                  action={
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onNavigate?.('budgets')}>
                      Set a budget
                    </button>
                  }
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <TransactionFormModal
        show={showForm}
        onHide={() => setShowForm(false)}
        onSaved={() => toast.success('Transaction added.')}
      />
    </div>
  );
}

export default DashboardView;
