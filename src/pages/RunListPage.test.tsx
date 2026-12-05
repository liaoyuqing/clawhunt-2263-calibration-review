import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RunListPage } from './RunListPage';
import { mocks } from '../mocks/data';

const account = mocks.accounts.find((item) => item.id === 'u-3001')!;

// 列表页把筛选条件放在 URL query 上，所以测试必须给它一个真路由；
// 顺手挂一个位置探针，用来看清“筛选是否真的写回了地址栏”。
function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.search}</div>;
}

function renderList(entry = '/calibration/runs') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <RunListPage account={account} />
      <LocationProbe />
    </MemoryRouter>,
  );
}

const rows = () => screen.getAllByRole('row').slice(1); // 去掉表头行
const countText = () => screen.getByTestId('run-list-count').textContent ?? '';
const location = () => screen.getByTestId('location').textContent ?? '';

// 「数据偏旧」是按今天算的，必须冻结时钟才能断言到具体哪几行，
// 否则跑到第 8 天这条用例自己就红了。
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date('2026-11-25T09:00:00+08:00') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('运行列表页', () => {
  it('首屏 5 行、计数文案写总数 6，翻到第 2 页看到第 6 条', async () => {
    const user = userEvent.setup();
    renderList();

    await waitFor(() => expect(countText()).toBe('共 6 条运行记录'));
    expect(rows()).toHaveLength(5);
    expect(screen.getByText('CAL-2026-1121')).toBeInTheDocument();
    expect(screen.queryByText('CAL-2026-1126')).toBeNull();

    await user.click(screen.getByText('2', { selector: '.t-pagination__number' }));
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(screen.getByText('CAL-2026-1126')).toBeInTheDocument();
    // 翻页也走 URL，刷新后还在第 2 页
    expect(location()).toContain('page=2');
  });

  it('按状态过滤后只剩失败的那一条', async () => {
    renderList('/calibration/runs?status=failed');
    await waitFor(() => expect(countText()).toBe('共 1 条运行记录'));
    expect(rows()).toHaveLength(1);
    expect(screen.getByText('CAL-2026-1124')).toBeInTheDocument();
  });

  it('按数据类型过滤后只剩该类型的两条', async () => {
    renderList('/calibration/runs?data_type=会员活跃度宽表');
    await waitFor(() => expect(countText()).toBe('共 2 条运行记录'));
    expect(rows()).toHaveLength(2);
    expect(screen.getByText('CAL-2026-1121')).toBeInTheDocument();
    expect(screen.getByText('CAL-2026-1125')).toBeInTheDocument();
  });

  it('两个条件同时生效时取交集，且重新挂载（模拟刷新）后仍然生效', async () => {
    const entry = '/calibration/runs?type=weight&data_type=会员活跃度宽表';
    const first = renderList(entry);
    await waitFor(() => expect(countText()).toBe('共 2 条运行记录'));
    expect(rows()).toHaveLength(2);
    first.unmount();

    // 重新挂载 = 浏览器刷新：状态只能来自 URL，组件内部没有别处可存
    renderList(entry);
    await waitFor(() => expect(countText()).toBe('共 2 条运行记录'));
    expect(rows()).toHaveLength(2);
  });

  it('改筛选会把条件写回 URL query，并清掉旧页码', async () => {
    const user = userEvent.setup();
    renderList('/calibration/runs?page=2');
    await waitFor(() => expect(rows()).toHaveLength(1));

    // TDesign 的 Select 既不给 input 打 role，也不把当前值渲染成文本节点，
    // 只能按 DOM 顺序取第 3 个可见输入框（类型 / 数据类型 / 状态）点开。
    const inputs = document.querySelectorAll<HTMLInputElement>('input.t-input__inner');
    expect(inputs.length).toBeGreaterThanOrEqual(3);
    await user.click(inputs[2]);

    // 选项渲染在 body 上的 .t-select__dropdown 里，且文字包在 option 内的 span 中，
    // 所以先等下拉面板出现，再在面板内部按文本点选项。
    const dropdown = await waitFor(() => {
      const node = document.querySelector<HTMLElement>('.t-select__dropdown');
      expect(node).not.toBeNull();
      return node!;
    });
    await user.click(within(dropdown).getByText('失败'));

    await waitFor(() => expect(location()).toContain('status=failed'));
    expect(location()).not.toContain('page=2');
    // 重新取数有 90ms 延迟，必须等到表格真的换成过滤后的那一行
    await waitFor(() => expect(screen.getByText('CAL-2026-1124')).toBeInTheDocument());
    expect(screen.queryByText('CAL-2026-1121')).toBeNull();
  });

  it('数据偏旧标记只出现在截止日超过 7 天的行上', async () => {
    renderList();
    await waitFor(() => expect(rows()).toHaveLength(5));

    const flagged = rows().filter((row) => within(row).queryByText('数据偏旧') !== null);
    expect(flagged).toHaveLength(2);
    const codes = flagged.map((row) => within(row).getAllByRole('cell')[0].textContent);
    expect(codes).toEqual(['CAL-2026-1124', 'CAL-2026-1125']);

    // 11-18 距 11-25 正好 7 天，边界上不算偏旧；11-10 / 11-12 才算
    const fresh = rows().find((row) => within(row).queryByText('CAL-2026-1123') !== null)!;
    expect(within(fresh).queryByText('数据偏旧')).toBeNull();
  });
});
