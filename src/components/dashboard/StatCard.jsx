/** Compact KPI card with optional month-over-month delta. */
export function StatCard({ label, value, icon, tone = 'primary', delta = null, hint = '', invertDelta = false }) {
  const hasDelta = Number.isFinite(delta);
  const positive = invertDelta ? delta < 0 : delta > 0;
  const deltaTone = !hasDelta || delta === 0 ? 'text-body-secondary' : positive ? 'text-success' : 'text-danger';

  return (
    <div className={`card border-0 h-100 stat-card stat-${tone}`}>
      <div className="card-body">
        <div className="d-flex align-items-start justify-content-between gap-2">
          <div className="min-w-0">
            <p className="text-body-secondary small text-uppercase fw-semibold mb-1">{label}</p>
            <p className="h4 mb-0 text-truncate" title={String(value)}>
              {value}
            </p>
          </div>
          <span
            className={`d-inline-flex align-items-center justify-content-center rounded-3 bg-${tone}-subtle text-${tone}`}
            style={{ width: 44, height: 44, flex: '0 0 auto' }}
            aria-hidden="true"
          >
            <i className={`bi ${icon} fs-5`} />
          </span>
        </div>

        {hasDelta || hint ? (
          <p className={`small mb-0 mt-2 ${hasDelta ? deltaTone : 'text-body-secondary'}`}>
            {hasDelta ? (
              <>
                <i
                  className={`bi ${delta > 0 ? 'bi-arrow-up-right' : delta < 0 ? 'bi-arrow-down-right' : 'bi-dash'} me-1`}
                  aria-hidden="true"
                />
                {Math.abs(delta).toFixed(0)}% vs last month
              </>
            ) : (
              hint
            )}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default StatCard;
