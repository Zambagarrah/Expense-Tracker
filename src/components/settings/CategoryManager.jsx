import { useState } from 'react';
import { TX_TYPES } from '../../constants';
import { useTransactions } from '../../hooks/useTransactions';
import { useAccentColor } from '../../hooks/useAccentColor';
import { useToast } from '../../hooks/useToast';
import { validateCategory } from '../../utils/validation';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const PROTECTED_IDS = new Set(['other-income', 'other-expense']);
const ICON_CHOICES = [
  'bi-tag',
  'bi-basket',
  'bi-bus-front',
  'bi-house-door',
  'bi-lightning-charge',
  'bi-heart-pulse',
  'bi-mortarboard',
  'bi-controller',
  'bi-bag',
  'bi-piggy-bank',
  'bi-cash-stack',
  'bi-briefcase',
  'bi-gift',
  'bi-airplane',
  'bi-cup-hot',
  'bi-phone',
];

/** Create, recolour and delete categories. */
export function CategoryManager() {
  const { categories, transactions, addCategory, updateCategory, deleteCategory } = useTransactions();
  const accent = useAccentColor();
  const toast = useToast();

  const [draft, setDraft] = useState({ name: '', type: TX_TYPES.EXPENSE, color: '#0d6efd', icon: 'bi-tag' });
  const [error, setError] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);

  const usageCount = (id) => transactions.filter((tx) => tx.category === id).length;

  const handleSubmit = (event) => {
    event.preventDefault();
    const message = validateCategory(draft.name, categories);
    if (message) {
      setError(message);
      return;
    }
    addCategory(draft);
    toast.success(`Added the “${draft.name.trim()}” category.`);
    setDraft({ name: '', type: draft.type, color: '#0d6efd', icon: 'bi-tag' });
    setError('');
  };

  const grouped = [
    { type: TX_TYPES.INCOME, label: 'Income categories' },
    { type: TX_TYPES.EXPENSE, label: 'Expense categories' },
  ];

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-transparent">
        <h3 className="h6 mb-0">Categories</h3>
      </div>
      <div className="card-body">
        <form onSubmit={handleSubmit} className="row g-2 align-items-end mb-4" noValidate>
          <div className="col-12 col-md-4">
            <label className="form-label small mb-1" htmlFor="cat-name">
              Name
            </label>
            <input
              id="cat-name"
              type="text"
              className={`form-control ${error ? 'is-invalid' : ''}`}
              value={draft.name}
              onChange={(event) => {
                setDraft((c) => ({ ...c, name: event.target.value }));
                setError('');
              }}
              placeholder="e.g. Subscriptions"
            />
            {error ? <div className="invalid-feedback d-block">{error}</div> : null}
          </div>

          <div className="col-6 col-md-3">
            <label className="form-label small mb-1" htmlFor="cat-type">
              Type
            </label>
            <select
              id="cat-type"
              className="form-select"
              value={draft.type}
              onChange={(event) => setDraft((c) => ({ ...c, type: event.target.value }))}
            >
              <option value={TX_TYPES.EXPENSE}>Expense</option>
              <option value={TX_TYPES.INCOME}>Income</option>
            </select>
          </div>

          <div className="col-6 col-md-2">
            <label className="form-label small mb-1" htmlFor="cat-icon">
              Icon
            </label>
            <select
              id="cat-icon"
              className="form-select"
              value={draft.icon}
              onChange={(event) => setDraft((c) => ({ ...c, icon: event.target.value }))}
            >
              {ICON_CHOICES.map((icon) => (
                <option key={icon} value={icon}>
                  {icon.replace('bi-', '')}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-1">
            <label className="form-label small mb-1" htmlFor="cat-color">
              Colour
            </label>
            <input
              id="cat-color"
              type="color"
              className="form-control form-control-color w-100"
              value={draft.color}
              onChange={(event) => setDraft((c) => ({ ...c, color: event.target.value }))}
              title="Category colour"
            />
          </div>

          <div className="col-6 col-md-2">
            <button type="submit" className="btn btn-primary w-100">
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              Add
            </button>
          </div>
        </form>

        {grouped.map(({ type, label }) => (
          <div key={type} className="mb-3">
            <p className="small text-uppercase fw-semibold text-body-secondary mb-2">{label}</p>
            <ul className="list-group list-group-flush">
              {categories
                .filter((category) => category.type === type)
                .map((category) => (
                  <li key={category.id} className="list-group-item d-flex align-items-center gap-2 px-0">
                    <span
                      className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                      style={{
                        width: 32,
                        height: 32,
                        background: `${accent(category.color)}26`,
                        color: accent(category.color),
                      }}
                      aria-hidden="true"
                    >
                      <i className={`bi ${category.icon}`} />
                    </span>
                    <span className="flex-grow-1 text-truncate">{category.name}</span>
                    <span className="badge border bg-body-secondary text-body-secondary fw-normal">
                      {usageCount(category.id)} used
                    </span>
                    <input
                      type="color"
                      className="form-control form-control-color p-0 border-0"
                      style={{ width: 32, height: 32 }}
                      value={category.color}
                      onChange={(event) => updateCategory(category.id, { color: event.target.value })}
                      aria-label={`Colour for ${category.name}`}
                      title={`Colour for ${category.name}`}
                    />
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      disabled={PROTECTED_IDS.has(category.id)}
                      title={PROTECTED_IDS.has(category.id) ? 'Default fallback category' : 'Delete category'}
                      aria-label={`Delete ${category.name}`}
                      onClick={() => setPendingDelete(category)}
                    >
                      <i className="bi bi-trash" aria-hidden="true" />
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>

      <ConfirmDialog
        show={Boolean(pendingDelete)}
        title="Delete category"
        message={
          pendingDelete
            ? `Delete “${pendingDelete.name}”? ${usageCount(pendingDelete.id)} transaction(s) will move to the catch-all category.`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={() => {
          deleteCategory(pendingDelete.id);
          toast.success(`Deleted “${pendingDelete.name}”.`);
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

export default CategoryManager;
