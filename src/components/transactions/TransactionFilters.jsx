import { DATE_PRESETS, TX_TYPES } from '../../constants';
import { DEFAULT_FILTERS } from '../../utils/analytics';

/** Search + faceted filtering controls for the transactions list. */
export function TransactionFilters({ filters, onChange, categories, resultCount, totalCount }) {
  const update = (patch) => onChange({ ...filters, ...patch });
  const isFiltered = JSON.stringify({ ...filters, sortBy: '', sortDir: '' }) !==
    JSON.stringify({ ...DEFAULT_FILTERS, sortBy: '', sortDir: '' });

  return (
    <div className="card border-0 shadow-sm mb-3">
      <div className="card-body">
        <div className="row g-2 align-items-end">
          <div className="col-12 col-lg-4">
            <label className="form-label small mb-1" htmlFor="filter-search">
              Search
            </label>
            <div className="input-group">
              <span className="input-group-text">
                <i className="bi bi-search" aria-hidden="true" />
              </span>
              <input
                id="filter-search"
                type="search"
                className="form-control"
                placeholder="Description, note or category"
                value={filters.search}
                onChange={(event) => update({ search: event.target.value })}
              />
            </div>
          </div>

          <div className="col-6 col-lg-2">
            <label className="form-label small mb-1" htmlFor="filter-type">
              Type
            </label>
            <select
              id="filter-type"
              className="form-select"
              value={filters.type}
              onChange={(event) => update({ type: event.target.value })}
            >
              <option value="all">All types</option>
              <option value={TX_TYPES.INCOME}>Income</option>
              <option value={TX_TYPES.EXPENSE}>Expense</option>
            </select>
          </div>

          <div className="col-6 col-lg-3">
            <label className="form-label small mb-1" htmlFor="filter-category">
              Category
            </label>
            <select
              id="filter-category"
              className="form-select"
              value={filters.category}
              onChange={(event) => update({ category: event.target.value })}
            >
              <option value="all">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-lg-3">
            <label className="form-label small mb-1" htmlFor="filter-date">
              Period
            </label>
            <select
              id="filter-date"
              className="form-select"
              value={filters.datePreset}
              onChange={(event) => update({ datePreset: event.target.value })}
            >
              {DATE_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          {filters.datePreset === 'custom' ? (
            <>
              <div className="col-6 col-lg-3">
                <label className="form-label small mb-1" htmlFor="filter-from">
                  From
                </label>
                <input
                  id="filter-from"
                  type="date"
                  className="form-control"
                  value={filters.from}
                  onChange={(event) => update({ from: event.target.value })}
                />
              </div>
              <div className="col-6 col-lg-3">
                <label className="form-label small mb-1" htmlFor="filter-to">
                  To
                </label>
                <input
                  id="filter-to"
                  type="date"
                  className="form-control"
                  value={filters.to}
                  onChange={(event) => update({ to: event.target.value })}
                />
              </div>
            </>
          ) : null}

          <div className="col-6 col-lg-3">
            <label className="form-label small mb-1" htmlFor="filter-min">
              Min amount
            </label>
            <input
              id="filter-min"
              type="number"
              min="0"
              className="form-control"
              placeholder="0"
              value={filters.minAmount}
              onChange={(event) => update({ minAmount: event.target.value })}
            />
          </div>

          <div className="col-6 col-lg-3">
            <label className="form-label small mb-1" htmlFor="filter-max">
              Max amount
            </label>
            <input
              id="filter-max"
              type="number"
              min="0"
              className="form-control"
              placeholder="Any"
              value={filters.maxAmount}
              onChange={(event) => update({ maxAmount: event.target.value })}
            />
          </div>

          <div className="col-12 col-lg-6 d-flex align-items-center justify-content-between gap-2">
            <span className="small text-body-secondary">
              Showing <strong>{resultCount}</strong> of {totalCount} transactions
            </span>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => onChange({ ...DEFAULT_FILTERS, sortBy: filters.sortBy, sortDir: filters.sortDir })}
              disabled={!isFiltered}
            >
              <i className="bi bi-x-circle me-1" aria-hidden="true" />
              Clear filters
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TransactionFilters;
