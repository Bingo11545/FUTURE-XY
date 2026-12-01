import { useId } from 'react';
import { formatNumber } from '@futurexy/shared';

/**
 * Small SVG charts built without a charting dependency: they scale with the
 * container, keep readable labels on mobile and expose each point as a native
 * tooltip for keyboard and pointer users.
 */
const SERIES_COLORS = ['#38bdf8', '#22d3ee', '#a78bfa', '#f472b6', '#facc15', '#4ade80'];

function labelIndices(length, max) {
  if (length <= max) return Array.from({ length }, (_, index) => index);
  const step = (length - 1) / (max - 1);
  return [...new Set(Array.from({ length: max }, (_, index) => Math.round(index * step)))];
}

export function TrendChart({ data = [], series = [], height = 240, ariaLabel = 'Traffic chart' }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  if (data.length === 0) return <p className="chart__empty">No traffic recorded in this period.</p>;

  const width = 640;
  const padding = { top: 14, right: 10, bottom: 26, left: 38 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxValue = Math.max(1, ...data.flatMap((row) => series.map((item) => Number(row[item.key]) || 0)));
  const stepX = data.length > 1 ? plotWidth / (data.length - 1) : plotWidth;
  const xAt = (index) => padding.left + index * stepX;
  const yAt = (value) => padding.top + plotHeight - ((Number(value) || 0) / maxValue) * plotHeight;

  const linePath = (key) =>
    data
      .map((row, index) => `${index === 0 ? 'M' : 'L'}${xAt(index).toFixed(1)},${yAt(row[key]).toFixed(1)}`)
      .join(' ');

  const areaPath = (key) =>
    `${linePath(key)} L${xAt(data.length - 1).toFixed(1)},${(padding.top + plotHeight).toFixed(1)} L${padding.left},${(
      padding.top + plotHeight
    ).toFixed(1)} Z`;

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${width} ${height}`} className="chart__svg" role="img" aria-label={ariaLabel}>
        <defs>
          {series.map((item, index) => (
            <linearGradient key={item.key} id={`${uid}-${index}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={item.color ?? SERIES_COLORS[index]} stopOpacity="0.34" />
              <stop offset="100%" stopColor={item.color ?? SERIES_COLORS[index]} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>

        {[0, 0.5, 1].map((ratio) => {
          const y = padding.top + plotHeight * (1 - ratio);
          return (
            <g key={ratio}>
              <line
                x1={padding.left}
                y1={y}
                x2={width - padding.right}
                y2={y}
                stroke="rgba(148,163,184,0.16)"
                strokeDasharray={ratio === 0 ? '0' : '4 6'}
                strokeWidth="1"
              />
              <text x={padding.left - 8} y={y + 4} textAnchor="end" className="chart__axis">
                {formatNumber(Math.round(maxValue * ratio))}
              </text>
            </g>
          );
        })}

        {series.map((item, index) => {
          const color = item.color ?? SERIES_COLORS[index];
          return (
            <g key={item.key}>
              <path d={areaPath(item.key)} fill={`url(#${uid}-${index})`} />
              <path
                d={linePath(item.key)}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              {data.length <= 31
                ? data.map((row, pointIndex) => (
                    <circle key={row.key ?? pointIndex} cx={xAt(pointIndex)} cy={yAt(row[item.key])} r="2.5" fill={color}>
                      <title>{`${row.label ?? row.key} · ${item.label}: ${formatNumber(row[item.key])}`}</title>
                    </circle>
                  ))
                : null}
            </g>
          );
        })}

        {labelIndices(data.length, 6).map((index) => (
          <text key={index} x={xAt(index)} y={height - 8} textAnchor="middle" className="chart__axis">
            {data[index].label}
          </text>
        ))}
      </svg>

      <ul className="chart__legend">
        {series.map((item, index) => (
          <li key={item.key}>
            <span className="chart__dot" style={{ background: item.color ?? SERIES_COLORS[index] }} aria-hidden="true" />
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BarChart({
  data = [],
  valueKey = 'visitors',
  labelKey = 'label',
  height = 200,
  color = '#38bdf8',
  ariaLabel = 'Bar chart',
}) {
  if (data.length === 0) return <p className="chart__empty">No traffic recorded in this period.</p>;

  const width = 640;
  const padding = { top: 14, right: 8, bottom: 24, left: 32 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxValue = Math.max(1, ...data.map((row) => Number(row[valueKey]) || 0));
  const slot = plotWidth / data.length;
  const barWidth = Math.max(2, Math.min(18, slot * 0.68));

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${width} ${height}`} className="chart__svg" role="img" aria-label={ariaLabel}>
        <line
          x1={padding.left}
          y1={padding.top + plotHeight}
          x2={width - padding.right}
          y2={padding.top + plotHeight}
          stroke="rgba(148,163,184,0.22)"
        />

        {data.map((row, index) => {
          const value = Number(row[valueKey]) || 0;
          const barHeight = (value / maxValue) * plotHeight;
          const x = padding.left + index * slot + (slot - barWidth) / 2;
          const y = padding.top + plotHeight - barHeight;

          return (
            <rect
              key={row.key ?? index}
              x={x}
              y={y}
              width={barWidth}
              height={Math.max(value > 0 ? 1.5 : 0, barHeight)}
              rx={Math.min(3, barWidth / 2)}
              fill={color}
              opacity="0.85"
            >
              <title>{`${row[labelKey]}: ${formatNumber(value)}`}</title>
            </rect>
          );
        })}

        {labelIndices(data.length, 7).map((index) => (
          <text
            key={index}
            x={padding.left + index * slot + slot / 2}
            y={height - 6}
            textAnchor="middle"
            className="chart__axis"
          >
            {data[index][labelKey]}
          </text>
        ))}

        <text x={padding.left - 6} y={padding.top + 4} textAnchor="end" className="chart__axis">
          {formatNumber(maxValue)}
        </text>
        <text x={padding.left - 6} y={padding.top + plotHeight + 4} textAnchor="end" className="chart__axis">
          0
        </text>
      </svg>
    </div>
  );
}

export function HorizontalBars({
  items = [],
  labelKey = 'path',
  valueKey = 'views',
  secondaryKey,
  emptyLabel = 'Nothing recorded in this period.',
}) {
  if (items.length === 0) return <p className="chart__empty">{emptyLabel}</p>;

  const maxValue = Math.max(1, ...items.map((item) => Number(item[valueKey]) || 0));

  return (
    <ul className="barlist">
      {items.map((item, index) => {
        const value = Number(item[valueKey]) || 0;
        const label = item[labelKey] || 'Unknown';

        return (
          <li className="barlist__row" key={`${label}-${index}`}>
            <div className="barlist__meta">
              <span className="barlist__label" title={label}>
                {label}
                {secondaryKey && item[secondaryKey] ? (
                  <span className="barlist__sub"> · {item[secondaryKey]}</span>
                ) : null}
              </span>
              <span className="barlist__value">{formatNumber(value)}</span>
            </div>
            <div className="barlist__track">
              <span style={{ width: `${Math.max(3, Math.round((value / maxValue) * 100))}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function DonutChart({
  items = [],
  labelKey = 'source',
  valueKey = 'count',
  centerLabel = 'Sessions',
  formatLabel = (value) => value,
}) {
  const total = items.reduce((sum, item) => sum + (Number(item[valueKey]) || 0), 0);

  if (total === 0) return <p className="chart__empty">No sessions recorded in this period.</p>;

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="donut">
      <svg viewBox="0 0 120 120" className="donut__svg" role="img" aria-label={`${centerLabel} by source`}>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(148,163,184,0.14)" strokeWidth="14" />
        {items.map((item, index) => {
          const value = Number(item[valueKey]) || 0;
          const dash = (value / total) * circumference;
          const circle = (
            <circle
              key={item[labelKey]}
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={SERIES_COLORS[index % SERIES_COLORS.length]}
              strokeWidth="14"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 60 60)"
            >
              <title>{`${formatLabel(item[labelKey])}: ${formatNumber(value)}`}</title>
            </circle>
          );
          offset += dash;
          return circle;
        })}
        <text x="60" y="58" textAnchor="middle" className="donut__total">
          {formatNumber(total)}
        </text>
        <text x="60" y="72" textAnchor="middle" className="donut__caption">
          {centerLabel}
        </text>
      </svg>

      <ul className="donut__legend">
        {items.map((item, index) => (
          <li key={item[labelKey]}>
            <span
              className="chart__dot"
              style={{ background: SERIES_COLORS[index % SERIES_COLORS.length] }}
              aria-hidden="true"
            />
            {formatLabel(item[labelKey])}
            <strong>{formatNumber(item[valueKey])}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
