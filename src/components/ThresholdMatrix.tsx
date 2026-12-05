import { useState } from 'react';
import type { ThresholdRow } from '../types';
import { formatPercent } from '../lib/format';

const RISK_LABEL: Record<ThresholdRow['risk'], { text: string; color: string; bg: string }> = {
  low: { text: '低风险', color: '#2ba471', bg: '#e8f8f2' },
  medium: { text: '中风险', color: '#b25d00', bg: '#fff3e3' },
  high: { text: '高风险', color: '#d54941', bg: '#fdeceb' },
};

export function ThresholdMatrix({ rows }: { rows: ThresholdRow[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <table className="grid" data-testid="threshold-table">
      <thead>
        <tr>
          <th>方案</th>
          <th className="num">推荐阈值</th>
          <th className="num">覆盖率</th>
          <th className="num">预计通过率</th>
          <th>风险标记</th>
          <th>说明</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const risk = RISK_LABEL[row.risk];
          const open = expanded === row.plan;
          return [
            <tr key={row.plan} onClick={() => setExpanded(open ? null : row.plan)} style={{ cursor: 'pointer' }}>
              <td>{open ? '▾' : '▸'} {row.plan}</td>
              <td className="num">{row.threshold.toFixed(2)}</td>
              <td className="num">{formatPercent(row.coverage)}</td>
              <td className="num">{formatPercent(row.expected_pass_rate)}</td>
              <td><span style={{ color: risk.color, background: risk.bg, borderRadius: 3, padding: '1px 6px', fontSize: 12 }}>{risk.text}</span></td>
              <td style={{ color: '#5c6470' }}>{row.note}</td>
            </tr>,
            open ? (
              <tr key={`${row.plan}-detail`}>
                <td colSpan={6} style={{ background: '#fafbfc', color: '#5c6470', fontSize: 12 }}>
                  分箱明细：阈值 {row.threshold.toFixed(2)} 下，覆盖 {formatPercent(row.coverage)} 的会员样本；
                  预计通过率 {formatPercent(row.expected_pass_rate)}；风险等级 {risk.text}。
                  该方案需在影子运行观察满 {row.risk === 'high' ? 14 : 7} 天后才可提交审批。
                </td>
              </tr>
            ) : null,
          ];
        })}
      </tbody>
    </table>
  );
}

