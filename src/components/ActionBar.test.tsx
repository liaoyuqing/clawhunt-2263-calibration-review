import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ActionBar, resolveActions } from './ActionBar';
import { mocks } from '../mocks/data';
import type { Account, RunActions, RunDetail } from '../types';

// 详情里的 actions 就是服务端裁剪后的投影，测试按「服务端会给出什么」直接构造，
// 不经过 UI 去拼权限——那正是这轮要证明前端做不到的事。
function makeActions(overrides: Partial<RunActions> = {}): RunActions {
  return { review: false, version: false, shadow: false, submit: false, approve: false, rollback: false, ...overrides };
}

function makeDetail(actions: Partial<RunActions>, overrides: Partial<RunDetail> = {}): RunDetail {
  const base = mocks.details['run-1121'];
  return { ...base, actions: makeActions(actions), ...overrides };
}

// 前端账号只有身份三件套：能力不在这个对象上，所以组件也无从读。
function makeAccount(id = 'u-3001'): Account {
  return { id, name: '测试账号', role: 'reviewer' };
}

const noop = async () => {};

function renderBar(detail: RunDetail, onRollback: () => Promise<void> = noop) {
  return render(
    <ActionBar
      detail={detail}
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

describe('动作矩阵', () => {
  it('矩阵只给 review 与 version 时，审批与回滚都不进入 DOM', () => {
    const detail = makeDetail({ review: true, version: true });
    const flags = resolveActions(detail);
    expect(flags).toEqual({ review: true, version: true, shadow: false, submit: false, approve: false, rollback: false });
    renderBar(detail);
    expect(screen.getByRole('button', { name: '填写复核结论' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '从候选创建权重版本' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '审批' })).toBeNull();
    expect(screen.queryByRole('button', { name: '回滚' })).toBeNull();
    expect(screen.getByTestId('approve-missing-note')).toBeInTheDocument();
  });

  it('approve 为 true 时审批按钮可见，无需前端再判断是不是发起人', () => {
    const detail = makeDetail({ review: true, approve: true });
    expect(resolveActions(detail).approve).toBe(true);
    renderBar(detail);
    expect(screen.getByTestId('approve-btn')).toBeInTheDocument();
  });

  it('发起人拿到的 approve 已被服务端置为 false，组件不渲染审批按钮', () => {
    // run-1121 的发起人是 u-3001：服务端对他的 approve 一定算成 false
    const detail = makeDetail({ review: true, approve: false });
    expect(detail.initiator_id).toBe('u-3001');
    expect(resolveActions(detail).approve).toBe(false);
    renderBar(detail);
    expect(screen.queryByTestId('approve-btn')).toBeNull();
  });

  it('启动影子运行的按钮只在未启动且矩阵允许时出现', () => {
    const notStarted = { ...mocks.details['run-1123'].shadow };
    const allowed = makeDetail({ shadow: true }, { shadow: notStarted });
    const denied = makeDetail({ review: true }, { shadow: notStarted });
    expect(resolveActions(allowed).shadow).toBe(true);
    expect(resolveActions(denied).shadow).toBe(false);
    renderBar(denied);
    expect(screen.queryByRole('button', { name: '启动影子运行' })).toBeNull();
  });

  it('账号对象上没有 capabilities 字段，页面读不到自己的能力清单', () => {
    const account = makeAccount();
    expect(Object.keys(account)).toEqual(['id', 'name', 'role']);
    expect((account as unknown as { capabilities?: unknown }).capabilities).toBeUndefined();
  });
});

describe('回滚二次确认', () => {
  it('弹窗展示将影响的企业数与运行数，未勾选前确认按钮禁用', async () => {
    const user = userEvent.setup();
    const onRollback = vi.fn(async () => {});
    renderBar(makeDetail({ rollback: true }), onRollback);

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
