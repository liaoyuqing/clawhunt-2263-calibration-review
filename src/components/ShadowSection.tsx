import { useMemo } from 'react';
import type { ShadowState } from '../types';
import { formatDate, formatPercent, formatRatio } from '../lib/format';
import { EChart } from './charts/EChart';

export function ShadowSection({ shadow, onStart, canStart }: { shadow: ShadowState; onStart?: () => void; canStart?: boolean }) {
  const option = useMemo(
    () => ({
      tooltip: { trigger: 'axis' },
      legend: { data: ['平均绝对差', '状态变化比例', '前 10 重合率'], right: 8, top: 0, itemWidth: 10, itemHeight: 10 },
      grid: { left: 46, right: 46, top: 34, bottom: 30 },
      xAxis: { type: 'category', data: shadow.daily.map((point) => point.date.slice(5)), boundaryGap: false },
      yAxis: [
        { type: 'value', name: '比例', min: 0, max: 1, splitLine: { lineStyle: { color: '#eef0f4' } } },
        { type: 'value', name: '重合率', min: 0.6, max: 1, splitLine: { show: false } },
      ],
      series: [
        { name: '平均绝对差', type: 'line', smooth: true, itemStyle: { color: '#0052d9' }, data: shadow.daily.map((point) => point.mean_abs_diff) },
        { name: '状态变化比例', type: 'line', smooth: true, itemStyle: { color: '#d54941' }, data: shadow.daily.map((point) => point.status_change_ratio) },
        { name: '前 10 重合率', type: 'line', smooth: true, yAxisIndex: 1, itemStyle: { color: '#2ba471' }, data: shadow.daily.map((point) => point.top10_overlap) },
      ],
    }),
    [shadow.daily],
  );

  if (shadow.status === 'not_started') {
    return (
      <div className="empty-state" data-testid="shadow-empty">
        <h4>尚未启动影子运行</h4>
        <p>影子运行会在不影响线上结果的前提下并行打分，至少需要观察 7 天才能提交审批。</p>
        {canStart && onStart ? (
          <button className="t-button t-button--variant-base t-button--theme-primary" style={{ marginTop: 8, height: 32, padding: '0 16px' }} onClick={onStart}>
            启动影子运行
          </button>
        ) : (
          <p style={{ color: '#8a9099' }}>当前账号无启动权限，请交由校准负责人启动。</p>
        )}
      </div>
    );
  }

  return (
    <div data-testid="shadow-running">
      <div className="shadow-strip">
        <span>影子状态：{shadow.status === 'running' ? '进行中' : '已结束'}</span>
        <span>启动日：{shadow.started_at ? formatDate(shadow.started_at) : '—'}</span>
        <span>观察周期：{shadow.total_days} 天</span>
        <span className="countdown" data-testid="shadow-remaining">剩余 {shadow.remaining_days} 天</span>
        {shadow.status === 'running' ? <span style={{ color: '#8a9099' }}>每 30 秒刷新，页面隐藏时暂停</span> : null}
      </div>
      <EChart
        option={option}
        height={280}
        ariaLabel="影子运行每日差异折线图"
        fallback={shadow.daily.map((point) => (
          <div className="chart-fallback__col" key={point.date}>
            <div className="chart-fallback__bar" style={{ height: `${point.mean_abs_diff * 500}px` }} title={`平均绝对差 ${formatRatio(point.mean_abs_diff)}`} />
            <div className="chart-fallback__bar chart-fallback__bar--alt" style={{ height: `${point.top10_overlap * 120}px` }} title={`前 10 重合率 ${formatPercent(point.top10_overlap)}`} />
            <div className="chart-fallback__label">{point.date.slice(5)}</div>
          </div>
        ))}
      />
      <div className="legend">
        <span><i style={{ background: '#0052d9' }} />平均绝对差</span>
        <span><i style={{ background: '#d54941' }} />状态变化比例</span>
        <span><i style={{ background: '#2ba471' }} />前 10 重合率</span>
        <span>左轴为比例，右轴为重合率</span>
      </div>
    </div>
  );
}

