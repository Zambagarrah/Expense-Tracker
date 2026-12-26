import { useId } from 'react';

/**
 * Grouped income vs expense bar chart drawn with plain SVG - no chart library,
 * so it inherits theme colours and stays tiny.
 */
export function TrendChart({ data = [], height = 220, formatValue = (v) => v, labelFor = (d) => d.key }) {
  const titleId = useId();
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const paddingTop = 16;
  const paddingBottom = 34;
  const chartHeight = height - paddingTop - paddingBottom;
  const groupWidth = 100 / Math.max(1, data.length);
  const gridLines = 4;

  return (
    <div className="w-100">
      <svg
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        style={{ width: '100%', height, overflow: 'visible' }}
        role="img"
        aria-labelledby={titleId}
      >
        <title id={titleId}>Monthly income versus expenses</title>

        {Array.from({ length: gridLines + 1 }, (_, i) => {
          const y = paddingTop + (chartHeight / gridLines) * i;
          return (
            <line
              key={i}
              x1="0"
              x2="100"
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeOpacity="0.12"
              strokeWidth="0.5"
              vectorEffect="non-scaling-stroke"
            />
          );
        })}

        {data.map((d, index) => {
          const groupX = index * groupWidth;
          const barWidth = groupWidth * 0.28;
          const incomeH = (d.income / max) * chartHeight;
          const expenseH = (d.expense / max) * chartHeight;
          return (
            <g key={d.key}>
              <rect
                x={groupX + groupWidth * 0.14}
                y={paddingTop + chartHeight - incomeH}
                width={barWidth}
                height={Math.max(incomeH, d.income > 0 ? 1.5 : 0)}
                fill="var(--bs-success)"
                rx="0.6"
              >
                <title>{`${labelFor(d)} income: ${formatValue(d.income)}`}</title>
              </rect>
              <rect
                x={groupX + groupWidth * 0.5}
                y={paddingTop + chartHeight - expenseH}
                width={barWidth}
                height={Math.max(expenseH, d.expense > 0 ? 1.5 : 0)}
                fill="var(--bs-danger)"
                rx="0.6"
              >
                <title>{`${labelFor(d)} expenses: ${formatValue(d.expense)}`}</title>
              </rect>
            </g>
          );
        })}

        <line
          x1="0"
          x2="100"
          y1={paddingTop + chartHeight}
          y2={paddingTop + chartHeight}
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <div className="d-flex justify-content-between mt-1">
        {data.map((d) => (
          <span key={d.key} className="small text-body-secondary text-center" style={{ width: `${groupWidth}%` }}>
            {labelFor(d)}
          </span>
        ))}
      </div>

      <div className="d-flex justify-content-center gap-3 mt-2 small">
        <span className="d-inline-flex align-items-center gap-1">
          <span aria-hidden="true" className="d-inline-block bg-success rounded" style={{ width: 10, height: 10 }} />
          Income
        </span>
        <span className="d-inline-flex align-items-center gap-1">
          <span aria-hidden="true" className="d-inline-block bg-danger rounded" style={{ width: 10, height: 10 }} />
          Expenses
        </span>
      </div>
    </div>
  );
}

export default TrendChart;
