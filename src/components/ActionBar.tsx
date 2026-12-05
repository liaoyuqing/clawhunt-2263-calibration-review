import { useState } from 'react';
import { Button, Dialog, Input, MessagePlugin } from 'tdesign-react';
import type { Account, Capability, RollbackConfirmation, RunDetail } from '../types';
import { RollbackConfirm } from './RollbackConfirm';
import { ReviewConclusionForm, type Conclusion } from './ReviewConclusionForm';

export interface ActionFlags {
  review: boolean;
  version: boolean;
  shadow: boolean;
  submit: boolean;
  approve: boolean;
  rollback: boolean;
}

// 能力表是唯一的渲染依据：没有对应 capability 的动作整块不进入 DOM，
// 而不是渲染成 disabled——避免无权限账号看到不该看到的入口。
export function resolveActions(detail: RunDetail, account: Account): ActionFlags {
  const own = (capability: Capability) => detail.permissions.includes(capability);
  const isInitiator = detail.initiator_id === account.id;
  return {
    review: own('review'),
    version: own('version:create'),
    shadow: own('shadow:start'),
    submit: own('submit'),
    approve: own('approve') && !isInitiator,
    rollback: own('rollback'),
  };
}

interface ActionBarProps {
  detail: RunDetail;
  account: Account;
  onReview: (payload: { conclusion: Conclusion; note: string }) => Promise<void>;
  onCreateVersion: (label: string) => Promise<void>;
  onStartShadow: () => Promise<void>;
  onSubmitApproval: () => Promise<void>;
  onApprove: () => Promise<void>;
  onRollback: (confirmation: RollbackConfirmation) => Promise<void>;
}

export function ActionBar(props: ActionBarProps) {
  const { detail, account } = props;
  const flags = resolveActions(detail, account);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [versionOpen, setVersionOpen] = useState(false);
  const [versionLabel, setVersionLabel] = useState('v2026.11.26-1');
  const [rollbackOpen, setRollbackOpen] = useState(false);
  const canSubmit = detail.shadow.status !== 'not_started' && detail.review.conclusion !== null;

  async function submitGated() {
    if (!canSubmit) {
      MessagePlugin.warning('需先填写复核结论并启动影子运行');
      return;
    }
    await props.onSubmitApproval();
  }

  return (
    <div className="action-bar" data-testid="action-bar">
      {flags.review ? <Button variant="outline" onClick={() => setReviewOpen(true)}>填写复核结论</Button> : null}
      {flags.version ? <Button variant="outline" onClick={() => setVersionOpen(true)}>从候选创建权重版本</Button> : null}
      {flags.shadow && detail.shadow.status === 'not_started' ? <Button variant="outline" onClick={() => void props.onStartShadow()}>启动影子运行</Button> : null}
      {flags.submit ? <Button theme="primary" onClick={() => void submitGated()}>提交审批</Button> : null}
      {flags.approve ? <Button theme="success" onClick={() => void props.onApprove()} data-testid="approve-btn">审批</Button> : null}
      {flags.rollback ? <Button theme="danger" variant="outline" onClick={() => setRollbackOpen(true)} data-testid="rollback-btn">回滚</Button> : null}
      {!flags.approve ? (
        <span className="action-bar__blocked" data-testid="approve-missing-note">
          审批入口仅对具备审批权限且非发起人的账号显示
        </span>
      ) : null}

      <Dialog visible={reviewOpen} header={`填写复核结论 · ${detail.code}`} width={560} onClose={() => setReviewOpen(false)} footer={null}>
        <ReviewConclusionForm
          runId={detail.id}
          onSubmit={async (payload) => {
            await props.onReview(payload);
            setReviewOpen(false);
          }}
        />
      </Dialog>

      <Dialog
        visible={versionOpen}
        header="从候选权重创建版本"
        width={480}
        onClose={() => setVersionOpen(false)}
        onConfirm={async () => {
          await props.onCreateVersion(versionLabel);
          setVersionOpen(false);
        }}
      >
        <div className="form-row">
          <div className="form-row__label">版本号</div>
          <Input value={versionLabel} onChange={(value) => setVersionLabel(value)} />
        </div>
        <p style={{ fontSize: 12, color: '#5c6470' }}>将本次候选权重快照固化为可回滚的版本；创建后可在版本列表查看差异。</p>
      </Dialog>

      <RollbackConfirm
        runId={detail.id}
        visible={rollbackOpen}
        onClose={() => setRollbackOpen(false)}
        onConfirm={async (confirmation) => {
          await props.onRollback(confirmation);
          setRollbackOpen(false);
        }}
      />
    </div>
  );
}
