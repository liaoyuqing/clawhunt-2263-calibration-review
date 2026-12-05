import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RollbackConfirm } from './RollbackConfirm';
import { fetchRollbackImpact } from '../services/calibration';
import type { RollbackImpact } from '../types';

vi.mock('../services/calibration', () => ({ fetchRollbackImpact: vi.fn() }));
const mockedImpact = vi.mocked(fetchRollbackImpact);

function makeImpact(companies: number): RollbackImpact {
  return {
    run_id: 'run-1121',
    affected_company_count: companies,
    affected_run_count: companies === 0 ? 0 : 4,
    scope_label: '企业健康分权重（全域）',
  };
}

function renderConfirm(onConfirm = vi.fn(async () => {})) {
  render(<RollbackConfirm runId="run-1121" visible onClose={() => {}} onConfirm={onConfirm} />);
  return onConfirm;
}

const confirmBtn = () => screen.getByTestId('rollback-confirm-btn');

beforeEach(() => {
  mockedImpact.mockReset();
});

// 门禁的三条分支各有一个用例：未知不放行、>0 必须勾选、=0 免勾选但文案要说清。
describe('回滚门禁', () => {
  it('影响面未知时只渲染错误态，确认按钮不可点也不会回调', async () => {
    mockedImpact.mockRejectedValue(new Error('影响范围评估结果缺失'));
    const onConfirm = renderConfirm();

    await waitFor(() => expect(screen.getByTestId('rollback-error')).toBeInTheDocument());
    expect(screen.getByTestId('rollback-error')).toHaveTextContent('影响范围评估失败');
    expect(screen.queryByTestId('rollback-impact')).toBeNull();
    expect(confirmBtn()).toHaveClass('t-is-disabled');
    await userEvent.setup().click(confirmBtn());
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('涉及 37 家企业时必须勾选，确认后回执带上该数字', async () => {
    mockedImpact.mockResolvedValue(makeImpact(37));
    const onConfirm = renderConfirm();
    const user = userEvent.setup();

    await waitFor(() => expect(screen.getByTestId('rollback-impact')).toBeInTheDocument());
    expect(screen.getByTestId('affected-company-count')).toHaveTextContent('37');
    expect(confirmBtn()).toHaveClass('t-is-disabled');

    await user.click(screen.getByRole('checkbox'));
    await waitFor(() => expect(confirmBtn()).not.toHaveClass('t-is-disabled'));
    await user.click(confirmBtn());
    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith({ acknowledged: true, impact_company_count: 37 }));
  });

  it('影响 0 家企业时不渲染勾选框，文案说明不影响任何企业且可直接确认', async () => {
    mockedImpact.mockResolvedValue(makeImpact(0));
    const onConfirm = renderConfirm();
    const user = userEvent.setup();

    await waitFor(() => expect(screen.getByTestId('rollback-impact-zero')).toBeInTheDocument());
    expect(screen.getByTestId('rollback-impact-zero')).toHaveTextContent('本次回滚不影响任何企业');
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(confirmBtn()).not.toHaveClass('t-is-disabled');

    await user.click(confirmBtn());
    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith({ acknowledged: true, impact_company_count: 0 }));
  });
});
