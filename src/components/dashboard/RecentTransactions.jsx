import { TX_TYPES } from '../../constants';
import { useAccentColor } from '../../hooks/useAccentColor';
import { formatCurrency, formatRelativeDay } from '../../utils/format';
import { EmptyState } from '../ui/EmptyState';

/** Compact activity feed of the newest transactions. */
export function RecentTransactions({ transactions, getCategory, currency, onViewAll }) {
  const accent = useAccentColor();

  return (
    <div className="card border-0 shadow-sm h-100">
      <div className="card-header bg-transparent d-flex align-items-center justify-content-between">
        <h3 className="h6 mb-0">Recent activity</h3>
        {onViewAll ? (
          <button type="button" className="btn btn-sm btn-link text-decoration-none p-0" onClick={onViewAll}>
            View all
          </button>
        ) : null}
      </div>
      <div className="card-body p-0">
        {transactions.length === 0 ? (
          <EmptyState compact icon="bi-clock-history" title="No activity yet" description="Add a transaction to see it here." />
        ) : (
          <ul className="list-group list-group-flush">
            {transactions.map((tx) => {
              const category = getCategory(tx.category);
              const isIncome = tx.type === TX_TYPES.INCOME;
              return (
                <li key={tx.id} className="list-group-item d-flex align-items-center gap-3">
                  <span
                    className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                    style={{
                      width: 36,
                      height: 36,
                      background: `${accent(category.color)}26`,
                      color: accent(category.color),
                    }}
                    aria-hidden="true"
                  >
                    <i className={`bi ${category.icon}`} />
                  </span>
                  <div className="flex-grow-1 min-w-0">
                    <div className="fw-semibold text-truncate">{tx.description}</div>
                    <div className="small text-body-secondary">
                      {category.name} · {formatRelativeDay(tx.date)}
                    </div>
                  </div>
                  <span className={`fw-semibold text-nowrap ${isIncome ? 'text-success' : 'text-danger'}`}>
                    {isIncome ? '+' : '−'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export default RecentTransactions;
