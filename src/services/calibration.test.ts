import { describe, expect, it } from 'vitest';
import { approveRun, fetchRuns, fetchRun, rollbackRun } from './calibration';
import { mocks } from '../mocks/data';

const reviewer = mocks.accounts.find((item) => item.id === 'u-3003')!;
const approver = mocks.accounts.find((item) => item.id === 'u-3002')!;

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
    await expect(rollbackRun('run-1121', reviewer)).rejects.toThrow('403 无权限执行 rollback');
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

