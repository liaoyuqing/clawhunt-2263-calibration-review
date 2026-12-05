import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ActionBar } from '../src/components/ActionBar';
import { mocks } from '../src/mocks/data';

// 反向对照（故意写错的期望，用来证明这套断言真的会变红）。
// 服务层给 u-3003 的动作矩阵里 approve 是 false，本应看不到审批按钮；
// 这里断言它「看得到」，若这条通过，说明动作矩阵压根没接进渲染，
// 前面 AC2 的通过也就不可信。
const detail = {
  ...mocks.details['run-1121'],
  actions: { review: true, version: false, shadow: false, submit: false, approve: false, rollback: false },
};
const noop = async () => {};

describe('反向对照', () => {
  it('【应当失败】approve 为 false 的账号也能看到审批按钮', () => {
    render(
      <ActionBar
        detail={detail}
        onReview={noop} onCreateVersion={noop} onStartShadow={noop}
        onSubmitApproval={noop} onApprove={noop} onRollback={noop}
      />,
    );
    expect(screen.queryByTestId('approve-btn')).not.toBeNull();
  });
});
