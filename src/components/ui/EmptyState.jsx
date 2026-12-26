/** Friendly placeholder shown when a list or chart has no data. */
export function EmptyState({ icon = 'bi-inbox', title, description, action = null, compact = false }) {
  return (
    <div className={`text-center text-body-secondary ${compact ? 'py-3' : 'py-5'}`}>
      <i className={`bi ${icon} d-block mb-2`} style={{ fontSize: compact ? '1.75rem' : '2.5rem' }} aria-hidden="true" />
      <p className="fw-semibold mb-1">{title}</p>
      {description ? <p className="small mb-3">{description}</p> : null}
      {action}
    </div>
  );
}

export default EmptyState;
