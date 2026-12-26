import { useState } from 'react';
import { Dropdown } from 'react-bootstrap';
import { BILL_STATUS } from '../../constants';
import { useAccentColor } from '../../hooks/useAccentColor';
import { formatCurrency, formatDate } from '../../utils/format';
import { validateAmountField } from '../../utils/validation';

/**
 * One line of the monthly checklist: tick it off, correct the amount for this
 * month, skip it, or manage the underlying bill.
 */
export function BillRow({ row, category, currency, onTogglePaid, onAmountChange, onSkip, onUnskip, onEdit, onDelete }) {
  const accent = useAccentColor();
  const [editing, setEditing] = useState(null);

  const isPaid = row.status === BILL_STATUS.PAID;
  const isSkipped = row.status === BILL_STATUS.SKIPPED;
  const color = accent(category?.color ?? '#6c757d');

  const submitAmount = (event) => {
    event.preventDefault();
    const error = validateAmountField(editing.value, { allowZero: false });
    if (error) {
      setEditing((current) => ({ ...current, error }));
      return;
    }
    onAmountChange(Number(editing.value));
    setEditing(null);
  };

  return (
    <li className={`list-group-item px-2 px-sm-3 ${isSkipped ? 'opacity-75' : ''}`}>
      <div className="d-flex align-items-center gap-2 gap-sm-3">
        <input
          type="checkbox"
          className="form-check-input flex-shrink-0 mt-0"
          style={{ width: 22, height: 22 }}
          checked={isPaid}
          disabled={isSkipped}
          aria-label={`Mark ${row.name} as ${isPaid ? 'unpaid' : 'paid'}`}
          onChange={onTogglePaid}
        />

        <span
          className="d-none d-sm-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
          style={{ width: 36, height: 36, background: `${color}26`, color }}
          aria-hidden="true"
        >
          <i className={`bi ${category?.icon ?? 'bi-receipt'}`} />
        </span>

        <div className="flex-grow-1 min-w-0">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className={`fw-semibold text-truncate ${isPaid || isSkipped ? 'text-decoration-line-through' : ''}`}>
              {row.name}
            </span>
            {isSkipped ? <span className="badge text-bg-secondary">Skipped</span> : null}
            {row.overdue ? <span className="badge text-bg-danger">Overdue</span> : null}
            {row.changedFromBase && !isSkipped ? (
              <span className="badge text-bg-info" title={`Usually ${formatCurrency(row.baseAmount, currency)}`}>
                Changed
              </span>
            ) : null}
          </div>
          <div className="small text-body-secondary text-truncate">
            {category?.name ?? 'Uncategorised'} · due {formatDate(row.dueDate, { day: 'numeric', month: 'short' })}
            {row.note ? ` · ${row.note}` : ''}
          </div>
        </div>

        {editing ? (
          <form className="d-flex align-items-center gap-1" onSubmit={submitAmount}>
            <div className="input-group input-group-sm" style={{ width: 150 }}>
              <span className="input-group-text">{currency}</span>
              <input
                type="number"
                min="0"
                step="0.01"
                className={`form-control ${editing.error ? 'is-invalid' : ''}`}
                value={editing.value}
                aria-label={`Amount for ${row.name}`}
                onChange={(event) => setEditing((current) => ({ ...current, value: event.target.value, error: '' }))}
                autoFocus
              />
            </div>
            <button type="submit" className="btn btn-sm btn-primary" aria-label={`Save amount for ${row.name}`}>
              <i className="bi bi-check-lg" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => setEditing(null)}
              aria-label="Cancel amount edit"
            >
              <i className="bi bi-x-lg" aria-hidden="true" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            className={`btn btn-sm btn-link text-decoration-none fw-semibold text-nowrap ${
              isPaid ? 'text-success' : 'text-body'
            }`}
            onClick={() => setEditing({ value: String(row.amount), error: '' })}
            aria-label={`Change amount for ${row.name}`}
            title="Click to change this month's amount"
          >
            {formatCurrency(row.amount, currency)}
          </button>
        )}

        <Dropdown align="end">
          <Dropdown.Toggle
            size="sm"
            variant="outline-secondary"
            id={`bill-menu-${row.id}`}
            aria-label={`More actions for ${row.name}`}
          />
          <Dropdown.Menu>
            <Dropdown.Item onClick={onEdit}>
              <i className="bi bi-pencil me-2" aria-hidden="true" />
              Edit bill
            </Dropdown.Item>
            {isSkipped ? (
              <Dropdown.Item onClick={onUnskip}>
                <i className="bi bi-arrow-counterclockwise me-2" aria-hidden="true" />
                Un-skip this month
              </Dropdown.Item>
            ) : (
              <Dropdown.Item onClick={onSkip}>
                <i className="bi bi-slash-circle me-2" aria-hidden="true" />
                Skip this month
              </Dropdown.Item>
            )}
            <Dropdown.Divider />
            <Dropdown.Item className="text-danger" onClick={onDelete}>
              <i className="bi bi-trash me-2" aria-hidden="true" />
              Delete bill
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      </div>
    </li>
  );
}

export default BillRow;
