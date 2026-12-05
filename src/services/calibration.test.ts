import { describe, expect, it } from 'vitest';
import { approveRun, fetchRuns, fetchRun, rollbackRun } from './calibration';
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

  it('权限由账号注入，同一运行对不同账号给出不同能力表', async () => {
    const asReviewer = await fetchRun('run-1121', reviewer);
    const asApprover = await fetchRun('run-1121', approver);
    expect(asReviewer.permissions).toEqual(['review']);
    expect(asApprover.permissions).toContain('approve');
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
