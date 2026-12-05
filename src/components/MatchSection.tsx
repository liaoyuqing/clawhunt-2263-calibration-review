import type { MetricRow, ExposureRow } from '../types';
import { formatInt, formatPercent, formatRatio, formatSigned } from '../lib/format';

export function formatMetric(row: MetricRow, value: number): string {
  if (row.format === 'percent') return formatPercent(value);
  if (row.format === 'index') return formatRatio(value);
  return formatRatio(value);
}

export function metricDelta(row: MetricRow): number {
  return row.candidate - row.current;
}

export function isImproved(row: MetricRow): boolean {
  const delta = metricDelta(row);
  return row.higher_is_better ? delta > 0 : delta < 0;
}

export function MatchMetrics({ metrics }: { metrics: MetricRow[] }) {
  return (
    <div className="metric-cards" data-testid="match-metrics">
      {metrics.map((row) => {
        const delta = metricDelta(row);
        const good = isImproved(row);
        return (
          <div className="metric-card" key={row.key}>
            <div className="metric-card__label">{row.label}</div>
            <div className="metric-card__value">{formatMetric(row, row.candidate)}</div>
            <div className={`metric-card__delta ${good ? 'delta-up' : 'delta-down'}`}>
              {row.higher_is_better ? '越高越好' : '越低越好'} · 当前 {formatMetric(row, row.current)} · Δ {formatSigned(delta, row.format === 'percent' ? 3 : 3)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ExposureTable({ rows }: { rows: ExposureRow[] }) {
  return (
    <table className="grid" data-testid="exposure-table">
      <thead>
        <tr>
          <th>会员分层</th>
          <th className="num">曝光量</th>
          <th className="num">点击率</th>
          <th className="num">转化率</th>
          <th className="num">较当前差异</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.segment}>
            <td>{row.segment}</td>
            <td className="num">{formatInt(row.impressions)}</td>
            <td className="num">{formatPercent(row.click_rate)}</td>
            <td className="num">{formatPercent(row.conversion_rate)}</td>
            <td className="num" style={{ color: row.delta >= 0 ? '#2ba471' : '#d54941' }}>{formatSigned(row.delta, 3)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

