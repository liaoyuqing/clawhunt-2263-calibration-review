import type { WeightRow } from '../types';
import { formatRatio, formatSigned } from '../lib/format';

export const WORSE_AUC_GAP = 0.02;

export function isWorse(row: WeightRow): boolean {
  return row.current_auc - row.candidate_auc > WORSE_AUC_GAP;
}

export function WeightCompareTable({ rows }: { rows: WeightRow[] }) {
  if (rows.length === 0) {
    return <div className="empty-state">当前运行没有权重明细。</div>;
  }
  return (
    <table className="grid" data-testid="weight-table">
      <thead>
        <tr>
          <th>特征</th>
          <th className="num">当前权重</th>
          <th className="num">候选权重</th>
          <th className="num">Δ 权重</th>
          <th className="num">当前 AUC</th>
          <th className="num">候选 AUC</th>
          <th className="num">候选 95% CI</th>
          <th className="num">当前 KS</th>
          <th className="num">候选 KS</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const worse = isWorse(row);
          return (
            <tr key={row.feature} className={worse ? 'row-worse' : undefined} data-testid={`weight-row-${row.feature}`}>
              <td>
                {row.label}
                <span style={{ color: '#8a9099', fontSize: 11, marginLeft: 6 }}>{row.feature}</span>
                {worse ? <span className="cell-flag">劣于当前</span> : null}
              </td>
              <td className="num">{formatRatio(row.current_weight, 2)}</td>
              <td className="num">{formatRatio(row.candidate_weight, 2)}</td>
              <td className="num">{formatSigned(row.candidate_weight - row.current_weight, 2)}</td>
              <td className="num">{formatRatio(row.current_auc)}</td>
              <td className="num">{formatRatio(row.candidate_auc)}</td>
              <td className="num">[{formatRatio(row.ci_low)}, {formatRatio(row.ci_high)}]</td>
              <td className="num">{formatRatio(row.current_ks)}</td>
              <td className="num">{formatRatio(row.candidate_ks)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

