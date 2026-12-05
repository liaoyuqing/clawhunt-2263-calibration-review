import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ActionBar, resolveActions } from './ActionBar';
import { mocks } from '../mocks/data';
import type { Account, Capability, RunDetail } from '../types';

function makeDetail(permissions: Capability[], overrides: Partial<RunDetail> = {}): RunDetail {
  const base = mocks.details['run-1121'];
  return { ...base, permissions, ...overrides };
}

function makeAccount(permissions: Capability[], id = 'u-3001'): Account {
  return { id, name: '测试账号', role: 'reviewer', permissions };
}

const noop = async () => {};

function renderBar(detail: RunDetail, account: Account, onRollback: () => Promise<void> = noop) {
  return render(
    <ActionBar
      detail={detail}
      account={account}
      onReview={noop}
      onCreateVersion={noop}
      onStartShadow={noop}
      onSubmitApproval={noop}
      onApprove={noop}
      onRollback={onRollback}
    />,
  );
}

// TDesign 的 Button 渲染成 div，禁用态落在 class 与 disabled 属性上，
// 这里同时断言两者，避免 only-class 的实现漏掉真实可点。
function expectDisabled(button: HTMLElement) {
  expect(button).toHaveClass('t-is-disabled');
  expect(button.getAttribute('disabled')).toBe('');
}

describe('能力表', () => {
  it('只有 review 与 version:create 时，审批与回滚都不进入 DOM', () => {
    const account = makeAccount(['review', 'version:create']);
    const flags = resolveActions(makeDetail(['review', 'version:create']), account);
    expect(flags).toEqual({ review: true, version: true, shadow: false, submit: false, approve: false, rollback: false });
    renderBar(makeDetail(['review', 'version:create']), account);
    expect(screen.getByRole('button', { name: '填写复核结论' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '从候选创建权重版本' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '审批' })).toBeNull();
    expect(screen.queryByRole('button', { name: '回滚' })).toBeNull();
    expect(screen.getByTestId('approve-missing-note')).toBeInTheDocument();
  });

  it('有 approve 权限但不是发起人时，审批按钮可见', () => {
    const account = makeAccount(['review', 'approve'], 'u-3002');
    const flags = resolveActions(makeDetail(['review', 'approve']), account);
    expect(flags.approve).toBe(true);
    renderBar(makeDetail(['review', 'approve']), account);
    expect(screen.getByTestId('approve-btn')).toBeInTheDocument();
  });

  it('发起人本人即使有 approve 也不渲染审批按钮（职责分离）', () => {
    const account = makeAccount(['review', 'approve'], 'u-3001');
    const flags = resolveActions(makeDetail(['review', 'approve']), account);
    expect(flags.approve).toBe(false);
    renderBar(makeDetail(['review', 'approve']), account);
    expect(screen.queryByTestId('approve-btn')).toBeNull();
  });

  it('启动影子运行的按钮只在未启动且有权限时出现', () => {
    const notStarted = { ...mocks.details['run-1123'].shadow };
    const withPerm = resolveActions(makeDetail(['shadow:start'], { shadow: notStarted }), makeAccount(['shadow:start']));
    const withoutPerm = resolveActions(makeDetail(['review'], { shadow: notStarted }), makeAccount(['review']));
    expect(withPerm.shadow).toBe(true);
    expect(withoutPerm.shadow).toBe(false);
    renderBar(makeDetail(['review'], { shadow: notStarted }), makeAccount(['review']));
    expect(screen.queryByRole('button', { name: '启动影子运行' })).toBeNull();
  });
});

describe('回滚二次确认', () => {
  it('弹窗展示将影响的企业数与运行数，未勾选前确认按钮禁用', async () => {
    const user = userEvent.setup();
    const onRollback = vi.fn(async () => {});
    renderBar(makeDetail(['rollback']), makeAccount(['rollback']), onRollback);

    await user.click(screen.getByTestId('rollback-btn'));
    await waitFor(() => expect(screen.getByTestId('rollback-impact')).toBeInTheDocument());

    expect(screen.getByTestId('affected-company-count')).toHaveTextContent('37');
    expect(screen.getByTestId('affected-run-count')).toHaveTextContent('4');
    expect(screen.getByText(/将影响/)).toHaveTextContent('回滚将影响37家企业，涉及4次校准运行。');

    const confirm = screen.getByTestId('rollback-confirm-btn');
    expectDisabled(confirm);
    await user.click(confirm);
    expect(onRollback).not.toHaveBeenCalled();

    const box = screen.getByRole('checkbox') as HTMLInputElement;
    await user.click(box);
    expect(box.checked).toBe(true);
    await waitFor(() => expect(screen.getByTestId('rollback-confirm-btn')).not.toHaveClass('t-is-disabled'));
    await user.click(screen.getByTestId('rollback-confirm-btn'));
    await waitFor(() => expect(onRollback).toHaveBeenCalledTimes(1));
  });
});

