import { describe, expect, it } from 'vitest';
import { approveRun, fetchRuns, fetchRun, rollbackRun } from './calibration';
import { listAccounts, resolveAccount } from './session';
import { mocks } from '../mocks/data';
import type { RollbackConfirmation } from '../types';

const reviewer = mocks.accounts.find((item) => item.id === 'u-3003')!;
const approver = mocks.accounts.find((item) => item.id === 'u-3002')!;

const goodConfirmation: RollbackConfirmation = { acknowledged: true, impact_company_count: 37 };

describe('mock 服务层', () => {
  it('类型筛选只返回对应类型，且总数随筛选变化', async () => {
    const all = await fetchRuns({ page: 1, pageSize: 5 });
    const weight = await fetchRuns({ type: 'weight', page: 1, pageSize: 5 });
    expect(all.total).toBe(6);
    expect(weight.total).toBe(2);
    expect(weight.items.every((item) => item.type === 'weight')).toBe(true);
  });

  it('数据截止日区间按闭区间过滤，越界的一条被排除', async () => {
    const page = await fetchRuns({ from: '2026-11-15', to: '2026-11-21', page: 1, pageSize: 10 });
    expect(page.items.map((item) => item.data_cutoff)).toEqual(['2026-11-20', '2026-11-21', '2026-11-18']);
  });

  it('无 approve 权限直接抛 403，不依赖 UI 隐藏', async () => {
    await expect(approveRun('run-1121', reviewer)).rejects.toThrow('403 无权限执行 approve');
    await expect(rollbackRun('run-1121', reviewer, goodConfirmation)).rejects.toThrow('403 无权限执行 rollback');
  });

  it('能力在服务层裁剪成布尔矩阵：同一运行对不同账号给出不同动作集', async () => {
    const asReviewer = await fetchRun('run-1121', reviewer);
    const asApprover = await fetchRun('run-1121', approver);
    expect(asReviewer.actions).toEqual({ review: true, version: false, shadow: false, submit: false, approve: false, rollback: false });
    expect(asApprover.actions.approve).toBe(true);
    expect(asApprover.actions.rollback).toBe(true);
  });

  it('下发给前端的能力只有布尔值：详情里既没有能力名也没有账号能力清单', async () => {
    const detail = await fetchRun('run-1121', approver);
    const keys = Object.keys(detail);
    expect(keys).not.toContain('permissions');
    expect(keys).toContain('actions');
    // 矩阵的键是动作，不是能力名：有 rollback 的人读不出 approve 是否存在
    expect(Object.keys(detail.actions)).toEqual(['review', 'version', 'shadow', 'submit', 'approve', 'rollback']);
    expect(Object.values(detail.actions).every((value) => typeof value === 'boolean')).toBe(true);
    // 下发给页面的账号只有身份三件套，能力留在服务端会话记录里
    expect(listAccounts().map((item) => Object.keys(item))).toEqual([['id', 'name', 'role'], ['id', 'name', 'role'], ['id', 'name', 'role']]);
    expect(Object.keys(resolveAccount('?as=u-3002'))).toEqual(['id', 'name', 'role']);
    // 而服务端自己的会话记录上仍然有能力清单（前端摸不到这一层）
    expect(approver.capabilities).toContain('approve');
  });

  it('审批准入与职责分离同源：发起人自己的运行 approve 恒为 false，直接调也拦', async () => {
    // run-1122 由 u-3002 发起，而 u-3002 恰是有 approve 能力的账号
    const own = await fetchRun('run-1122', approver);
    expect(own.initiator_id).toBe('u-3002');
    expect(own.actions.approve).toBe(false);
    await expect(approveRun('run-1122', approver)).rejects.toThrow('409 职责分离：发起人不能审批自己发起的校准');
    // 别人发起的运行，同一个账号 approve 为 true，且能通过服务层
    const other = await fetchRun('run-1121', approver);
    expect(other.actions.approve).toBe(true);
    await expect(approveRun('run-1121', approver)).resolves.toBeTruthy();
  });

  it('不存在的运行 id 给出中文错误而不是空页面', async () => {
    await expect(fetchRun('run-9999', approver)).rejects.toThrow('运行 run-9999 不存在');
  });
});

// 服务层兜底：前端的勾选与禁用只是第一道门禁，
// 绕过 DOM 直接调用 rollbackRun 也必须被拒。
describe('回滚的服务层兜底', () => {
  it('缺少人工确认时拒绝回滚', async () => {
    await expect(rollbackRun('run-1121', approver, { acknowledged: false, impact_company_count: 37 }))
      .rejects.toThrow('409 回滚需先确认影响面：缺少人工确认');
  });

  it('影响面未知时拒绝回滚：排队中的运行没有可回滚版本', async () => {
    // run-1125 状态为排队中，mock 不为它生成回滚影响面
    await expect(rollbackRun('run-1125', approver, { acknowledged: true, impact_company_count: 37 }))
      .rejects.toThrow('409 回滚需先确认影响面：影响范围评估结果缺失');
  });

  it('提交的企业数与评估结果不一致时拒绝回滚', async () => {
    await expect(rollbackRun('run-1121', approver, { acknowledged: true, impact_company_count: 0 }))
      .rejects.toThrow('409 回滚需先确认影响面：提交的企业数 0 与评估结果 37 不一致');
  });

  it('确认齐备且影响面一致时放行', async () => {
    await expect(rollbackRun('run-1121', approver, goodConfirmation)).resolves.toBeTruthy();
  });
});
