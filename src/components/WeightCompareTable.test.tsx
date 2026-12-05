import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WeightCompareTable, isWorse } from './WeightCompareTable';
import { mocks } from '../mocks/data';

describe('权重对比表', () => {
  it('Δ 权重为 0 时显示破折号而不是 +0.00', () => {
    const rows = [
      {
        feature: 'same_weight',
        label: '权重不变特征',
        current_weight: 0.2,
        candidate_weight: 0.2,
        current_auc: 0.7,
        candidate_auc: 0.71,
        ci_low: 0.69,
        ci_high: 0.73,
        current_ks: 0.3,
        candidate_ks: 0.31,
      },
    ];
    render(<WeightCompareTable rows={rows} />);
    const row = screen.getByTestId('weight-row-same_weight');
    const cells = within(row).getAllByRole('cell');
    expect(cells[3]).toHaveTextContent('—');
    expect(cells[3]).not.toHaveTextContent('+0.00');
  });

  it('置信区间渲染为闭区间两列合并文本', () => {
    render(<WeightCompareTable rows={[mocks.details['run-1121'].health.weights[0]]} />);
    expect(screen.getByText('[0.712, 0.744]')).toBeInTheDocument();
  });

  it('候选 AUC 低于当前超过 0.02 的行标记为劣于当前', () => {
    const base = mocks.details['run-1121'].health.weights[0];
    const worseRow = { ...base, candidate_auc: base.current_auc - 0.03 };
    expect(isWorse(worseRow)).toBe(true);
    render(<WeightCompareTable rows={[worseRow]} />);
    expect(screen.getByText('劣于当前')).toBeInTheDocument();
  });
});

