import { formatCurrency, formatPercent } from '../../utils/format';
import { useAccentColor } from '../../hooks/useAccentColor';

const TONE = { ok: 'success', warning: 'warning', over: 'danger' };

/** Single budget row with a labelled progress bar. */
export function BudgetProgress({ row, currency, onEdit = null, onRemove = null, children = null }) {
  const accent = useAccentColor();
  const tone = TONE[row.status] ?? 'secondary';
  const width = Math.min(100, row.percent);

  return (
    <div className="mb-3">
      <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
        <span className="d-inline-flex align-items-center gap-2 text-truncate">
          <span
            aria-hidden="true"
            className="rounded-circle flex-shrink-0"
            style={{ width: 10, height: 10, background: accent(row.color) }}
          />
          <span className="fw-semibold text-truncate">{row.label}</span>
          {row.status === 'over' ? (
            <span className="badge text-bg-danger">Over budget</span>
          ) : row.status === 'warning' ? (
            <span className="badge text-bg-warning">Close to limit</span>
          ) : null}
        </span>
        <span className="small text-nowrap">
          <strong>{formatCurrency(row.spent, currency)}</strong>
          <span className="text-body-secondary"> / {formatCurrency(row.limit, currency)}</span>
        </span>
      </div>

      <div className="progress" role="progressbar" aria-label={`${row.label} budget usage`} aria-valuenow={Math.round(row.percent)} aria-valuemin={0} aria-valuemax={100} style={{ height: 8 }}>
        <div className={`progress-bar bg-${tone}`} style={{ width: `${width}%` }} />
      </div>

      <div className="d-flex justify-content-between align-items-center mt-1">
        <span className="small text-body-secondary">
          {formatPercent(row.percent)} used ·{' '}
          {row.remaining >= 0
            ? `${formatCurrency(row.remaining, currency)} left`
            : `${formatCurrency(Math.abs(row.remaining), currency)} over`}
        </span>
        {onEdit || onRemove ? (
          <span className="d-flex gap-1">
            {onEdit ? (
              <button type="button" className="btn btn-sm btn-link p-0 text-decoration-none" onClick={onEdit}>
                Edit
              </button>
            ) : null}
            {onRemove ? (
              <button type="button" className="btn btn-sm btn-link p-0 text-decoration-none text-danger" onClick={onRemove}>
                Remove
              </button>
            ) : null}
          </span>
        ) : null}
      </div>

      {children}
    </div>
  );
}

export default BudgetProgress;
