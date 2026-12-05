import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ActionBar } from '../src/components/ActionBar';
import { mocks } from '../src/mocks/data';

// 反向对照（故意写错的期望，用来证明这套断言真的会变红）。
// 无 approve 权限的账号本应看不到审批按钮；这里断言它「看得到」，
// 若测试通过，说明能力表根本没生效，前面 AC2 的通过也就不可信。
const reviewer = mocks.accounts.find((item) => item.id === 'u-3003')!;
const detail = mocks.details['run-1121'];
const noop = async () => {};

describe('反向对照', () => {
  it('【应当失败】无 approve 权限的账号也能看到审批按钮', () => {
    render(
      <ActionBar
        detail={{ ...detail, permissions: reviewer.permissions }}
        account={reviewer}
        onReview={noop} onCreateVersion={noop} onStartShadow={noop}
        onSubmitApproval={noop} onApprove={noop} onRollback={noop}
      />,
    );
    expect(screen.queryByTestId('approve-btn')).not.toBeNull();
  });
});

