import { PAGE_SIZES } from '../../constants';

/** Page-size selector + numbered pagination with a sliding window. */
export function Pagination({ page, totalPages, start, end, total, pageSize, onPageChange, onPageSizeChange }) {
  if (total === 0) return null;

  const windowSize = 5;
  let first = Math.max(1, page - Math.floor(windowSize / 2));
  const last = Math.min(totalPages, first + windowSize - 1);
  first = Math.max(1, last - windowSize + 1);
  const pages = Array.from({ length: last - first + 1 }, (_, i) => first + i);

  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3">
      <div className="d-flex align-items-center gap-2">
        <label className="small text-body-secondary mb-0" htmlFor="page-size">
          Rows
        </label>
        <select
          id="page-size"
          className="form-select form-select-sm"
          style={{ width: 'auto' }}
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
        >
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        <span className="small text-body-secondary">
          {start}–{end} of {total}
        </span>
      </div>

      <nav aria-label="Transaction pages">
        <ul className="pagination pagination-sm mb-0">
          <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
            <button type="button" className="page-link" onClick={() => onPageChange(page - 1)} aria-label="Previous page">
              <i className="bi bi-chevron-left" aria-hidden="true" />
            </button>
          </li>
          {first > 1 ? (
            <li className="page-item disabled">
              <span className="page-link">…</span>
            </li>
          ) : null}
          {pages.map((p) => (
            <li key={p} className={`page-item ${p === page ? 'active' : ''}`}>
              <button
                type="button"
                className="page-link"
                onClick={() => onPageChange(p)}
                aria-current={p === page ? 'page' : undefined}
              >
                {p}
              </button>
            </li>
          ))}
          {last < totalPages ? (
            <li className="page-item disabled">
              <span className="page-link">…</span>
            </li>
          ) : null}
          <li className={`page-item ${page === totalPages ? 'disabled' : ''}`}>
            <button type="button" className="page-link" onClick={() => onPageChange(page + 1)} aria-label="Next page">
              <i className="bi bi-chevron-right" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

export default Pagination;
