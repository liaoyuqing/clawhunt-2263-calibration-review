import { useMemo } from 'react';
import type { DecileRow } from '../types';
import { formatPercent } from '../lib/format';
import { EChart } from './charts/EChart';

export function DecileBar({ rows }: { rows: DecileRow[] }) {
  const option = useMemo(
    () => ({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: { data: ['当前权重', '候选权重'], right: 8, top: 0, itemWidth: 10, itemHeight: 10 },
      grid: { left: 44, right: 16, top: 34, bottom: 28 },
      xAxis: { type: 'category', data: rows.map((row) => row.decile), axisTick: { show: false } },
      yAxis: { type: 'value', axisLabel: { formatter: (value: number) => `${Math.round(value * 100)}%` }, splitLine: { lineStyle: { color: '#eef0f4' } } },
      series: [
        {
          name: '当前权重',
          type: 'bar',
          barGap: '12%',
          itemStyle: { color: '#0052d9' },
          data: rows.map((row) => row.current_rate),
        },
        {
          name: '候选权重',
          type: 'bar',
          itemStyle: { color: '#f5a623' },
          data: rows.map((row) => row.candidate_rate),
        },
      ],
    }),
    [rows],
  );

  if (rows.length === 0) {
    return <div className="empty-state">暂无十分位数据。</div>;
  }

  const max = Math.max(...rows.flatMap((row) => [row.current_rate, row.candidate_rate]));

  return (
    <div>
      <EChart
        option={option}
        ariaLabel="十分位流失率对比柱状图"
        fallback={rows.map((row) => (
          <div className="chart-fallback__col" key={row.decile}>
            <div className="chart-fallback__bar" style={{ height: `${(row.current_rate / max) * 180}px` }} title={`当前 ${formatPercent(row.current_rate)}`} />
            <div className="chart-fallback__bar chart-fallback__bar--alt" style={{ height: `${(row.candidate_rate / max) * 180}px` }} title={`候选 ${formatPercent(row.candidate_rate)}`} />
            <div className="chart-fallback__label">{row.decile}</div>
          </div>
        ))}
      />
      <div className="legend">
        <span><i style={{ background: '#0052d9' }} />当前权重</span>
        <span><i style={{ background: '#f5a623' }} />候选权重</span>
        <span>Y 轴为各十分位内的流失率</span>
      </div>
    </div>
  );
}

