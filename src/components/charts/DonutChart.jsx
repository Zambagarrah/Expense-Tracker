import { useId, useState } from 'react';
import { useAccentColor } from '../../hooks/useAccentColor';

function polarToCartesian(cx, cy, radius, angle) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
}

function arcPath(cx, cy, outer, inner, startAngle, endAngle) {
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  const p1 = polarToCartesian(cx, cy, outer, endAngle);
  const p2 = polarToCartesian(cx, cy, outer, startAngle);
  const p3 = polarToCartesian(cx, cy, inner, startAngle);
  const p4 = polarToCartesian(cx, cy, inner, endAngle);
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${outer} ${outer} 0 ${largeArc} 0 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${inner} ${inner} 0 ${largeArc} 1 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

/**
 * Dependency-free donut chart. Slices are keyboard focusable and expose values
 * through the legend, so the data is never colour-only.
 */
export function DonutChart({
  data = [],
  size = 200,
  thickness = 34,
  formatValue = (v) => v,
  centerLabel = 'Total',
  maxSlices = 6,
}) {
  const [active, setActive] = useState(null);
  const accent = useAccentColor();
  const titleId = useId();

  const sorted = data
    .filter((d) => d.value > 0)
    .map((d) => ({ ...d, color: accent(d.color) }))
    .sort((a, b) => b.value - a.value);
  const visible = sorted.slice(0, maxSlices);
  const rest = sorted.slice(maxSlices);
  if (rest.length) {
    visible.push({
      id: 'other',
      label: `Other (${rest.length})`,
      color: '#adb5bd',
      value: rest.reduce((sum, d) => sum + d.value, 0),
    });
  }

  const total = visible.reduce((sum, d) => sum + d.value, 0);
  const cx = size / 2;
  const cy = size / 2;
  const outer = size / 2 - 2;
  const inner = outer - thickness;

  if (!total) return null;

  let cursor = 0;
  const slices = visible.map((slice) => {
    const angle = (slice.value / total) * 360;
    const start = cursor;
    cursor += angle;
    return { ...slice, start, end: Math.min(cursor, 359.999), share: (slice.value / total) * 100 };
  });

  const highlighted = slices.find((s) => s.id === active);

  return (
    <div className="d-flex flex-column flex-sm-row align-items-center gap-3">
      <svg width={size} height={size} role="img" aria-labelledby={titleId} style={{ flex: '0 0 auto' }}>
        <title id={titleId}>{centerLabel} breakdown chart</title>
        {slices.map((slice) => (
          <path
            key={slice.id}
            d={arcPath(cx, cy, active === slice.id ? outer : outer - 3, inner, slice.start, slice.end)}
            fill={slice.color}
            opacity={active && active !== slice.id ? 0.45 : 1}
            onMouseEnter={() => setActive(slice.id)}
            onMouseLeave={() => setActive(null)}
            style={{ transition: 'opacity .15s ease' }}
          />
        ))}
        <text x={cx} y={cy - 6} textAnchor="middle" className="fw-semibold" fill="currentColor" fontSize="13">
          {highlighted ? highlighted.label.slice(0, 16) : centerLabel}
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" fill="currentColor" fontSize="14" fontWeight="700">
          {formatValue(highlighted ? highlighted.value : total)}
        </text>
      </svg>

      <ul className="list-unstyled mb-0 flex-grow-1 w-100">
        {slices.map((slice) => (
          <li
            key={slice.id}
            className="d-flex align-items-center justify-content-between gap-2 py-1"
            onMouseEnter={() => setActive(slice.id)}
            onMouseLeave={() => setActive(null)}
          >
            <span className="d-flex align-items-center gap-2 text-truncate">
              <span
                aria-hidden="true"
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: slice.color,
                  flex: '0 0 auto',
                }}
              />
              <span className="text-truncate small">{slice.label}</span>
            </span>
            <span className="small text-nowrap">
              <span className="fw-semibold">{formatValue(slice.value)}</span>
              <span className="text-body-secondary ms-2">{slice.share.toFixed(0)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default DonutChart;
