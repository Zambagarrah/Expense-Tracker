import { TX_TYPES } from '../../constants';
import { formatCurrency, formatDate } from '../../utils/format';
import { readableTextColor } from '../../utils/color';
import { useAccentColor } from '../../hooks/useAccentColor';
import { EmptyState } from '../ui/EmptyState';

const COLUMNS = [
  { id: 'date', label: 'Date', sortable: true, className: '' },
  { id: 'description', label: 'Description', sortable: true, className: '' },
  { id: 'category', label: 'Category', sortable: true, className: 'd-none d-md-table-cell' },
  { id: 'amount', label: 'Amount', sortable: true, className: 'text-end' },
];

/** Sortable, selectable transaction table. */
export function TransactionTable({
  transactions,
  categories,
  currency,
  sortBy,
  sortDir,
  onSort,
  onEdit,
  onDelete,
  onDuplicate,
  selectedIds = [],
  onToggleSelect,
  onToggleSelectAll,
  emptyAction = null,
}) {
  const accent = useAccentColor();
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const allSelected = transactions.length > 0 && selectedIds.length === transactions.length;

  if (!transactions.length) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <EmptyState
            icon="bi-receipt"
            title="No transactions found"
            description="Adjust your filters, or record your first entry to get started."
            action={emptyAction}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col" style={{ width: 40 }}>
                <input
                  type="checkbox"
                  className="form-check-input"
                  aria-label="Select all transactions on this page"
                  checked={allSelected}
                  onChange={(event) => onToggleSelectAll(event.target.checked)}
                />
              </th>
              {COLUMNS.map((column) => (
                <th key={column.id} scope="col" className={column.className}>
                  {column.sortable ? (
                    <button
                      type="button"
                      className="btn btn-link p-0 text-decoration-none fw-semibold text-body"
                      onClick={() => onSort(column.id)}
                      aria-label={`Sort by ${column.label}`}
                    >
                      {column.label}
                      <i
                        className={`bi ms-1 ${
                          sortBy === column.id
                            ? sortDir === 'asc'
                              ? 'bi-sort-up'
                              : 'bi-sort-down'
                            : 'bi-filter text-body-tertiary'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              ))}
              <th scope="col" className="text-end">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((tx) => {
              const category = categoryMap.get(tx.category);
              const isIncome = tx.type === TX_TYPES.INCOME;
              return (
                <tr key={tx.id} className={selectedIds.includes(tx.id) ? 'table-active' : undefined}>
                  <td>
                    <input
                      type="checkbox"
                      className="form-check-input"
                      aria-label={`Select ${tx.description}`}
                      checked={selectedIds.includes(tx.id)}
                      onChange={() => onToggleSelect(tx.id)}
                    />
                  </td>
                  <td className="text-nowrap small">{formatDate(tx.date)}</td>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <span
                        className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                        style={{
                          width: 32,
                          height: 32,
                          background: `${accent(category?.color ?? '#6c757d')}26`,
                          color: accent(category?.color ?? '#6c757d'),
                        }}
                        aria-hidden="true"
                      >
                        <i className={`bi ${category?.icon ?? 'bi-tag'}`} />
                      </span>
                      <div className="min-w-0">
                        <div className="fw-semibold text-truncate">{tx.description}</div>
                        <div className="small text-body-secondary d-md-none">{category?.name ?? 'Uncategorised'}</div>
                        {tx.note ? <div className="small text-body-secondary text-truncate">{tx.note}</div> : null}
                      </div>
                    </div>
                  </td>
                  <td className="d-none d-md-table-cell">
                    <span
                      className="badge rounded-pill"
                      style={{
                        background: accent(category?.color ?? '#6c757d'),
                        color: readableTextColor(accent(category?.color ?? '#6c757d')),
                      }}
                    >
                      {category?.name ?? 'Uncategorised'}
                    </span>
                  </td>
                  <td className={`text-end fw-semibold text-nowrap ${isIncome ? 'text-success' : 'text-danger'}`}>
                    {isIncome ? '+' : '−'}
                    {formatCurrency(tx.amount, currency)}
                  </td>
                  <td className="text-end text-nowrap">
                    <div className="btn-group btn-group-sm">
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        title="Edit"
                        aria-label={`Edit ${tx.description}`}
                        onClick={() => onEdit(tx)}
                      >
                        <i className="bi bi-pencil" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        title="Duplicate"
                        aria-label={`Duplicate ${tx.description}`}
                        onClick={() => onDuplicate(tx)}
                      >
                        <i className="bi bi-files" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        title="Delete"
                        aria-label={`Delete ${tx.description}`}
                        onClick={() => onDelete(tx)}
                      >
                        <i className="bi bi-trash" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default TransactionTable;
