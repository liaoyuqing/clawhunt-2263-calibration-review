import { useEffect, useState } from 'react';
import { Button, Checkbox, Dialog, Loading } from 'tdesign-react';
import type { RollbackConfirmation, RollbackImpact } from '../types';
import { formatInt } from '../lib/format';
import { fetchRollbackImpact } from '../services/calibration';

interface RollbackConfirmProps {
  runId: string;
  visible: boolean;
  onClose: () => void;
  onConfirm: (confirmation: RollbackConfirmation) => Promise<void>;
}

// 回滚是不可逆操作，弹窗必须先拿到影响面数字才允许打开；
// 未取到 affected_company_count 时宁可不弹，也不放行一个没有数字的确认框。
export function RollbackConfirm({ runId, visible, onClose, onConfirm }: RollbackConfirmProps) {
  const [impact, setImpact] = useState<RollbackImpact | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ack, setAck] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let alive = true;
    setImpact(null);
    setError(null);
    setAck(false);
    fetchRollbackImpact(runId)
      .then((data) => { if (alive) setImpact(data); })
      .catch((err: Error) => { if (alive) setError(err.message); });
    return () => { alive = false; };
  }, [runId, visible]);

  // 门禁写成三个具名状态，不靠三元表达式和运算符优先级：
  // 1) impactKnown=false（影响面未知）-> 永远不可确认；
  // 2) 影响面已知且涉及企业 -> 必须勾选「我已知悉影响范围」；
  // 3) 影响面已知且为 0 家企业 -> 无需勾选，文案改说「本次回滚不影响任何企业」。
  const impactKnown = impact !== null;
  const affectedCompanies = impactKnown ? impact.affected_company_count : null;
  const needsAck = affectedCompanies !== null && affectedCompanies > 0;
  const confirmDisabled = !impactKnown || (needsAck && !ack);

  async function handleConfirm() {
    if (!impact || confirmDisabled) return;
    setPending(true);
    try {
      // 回执带上用户确认过的影响面数字，服务层据此校验，绕过 UI 直接调也会被拒。
      await onConfirm({ acknowledged: true, impact_company_count: impact.affected_company_count });
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      visible={visible}
      header="确认回滚到该权重版本"
      theme="warning"
      width={520}
      onClose={onClose}
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Button variant="outline" onClick={onClose}>取消</Button>
          <Button theme="danger" loading={pending} disabled={confirmDisabled} onClick={handleConfirm} data-testid="rollback-confirm-btn">
            确认回滚
          </Button>
        </div>
      }
    >
      {error ? (
        <div className="sec-error" data-testid="rollback-error">
          <strong>影响范围评估失败</strong>
          {error}；回滚入口已关闭，请稍后重试。
        </div>
      ) : !impactKnown ? (
        <div style={{ padding: '28px 0', textAlign: 'center' }}><Loading size="small" /> 正在评估影响范围…</div>
      ) : needsAck ? (
        <div className="rollback-impact" data-testid="rollback-impact">
          <p style={{ margin: 0 }}>
            回滚将影响
            <span className="rollback-impact__num" data-testid="affected-company-count">{formatInt(impact.affected_company_count)}</span>
            家企业，涉及
            <b data-testid="affected-run-count">{formatInt(impact.affected_run_count)}</b>
            次校准运行。
          </p>
          <p className="rollback-impact__scope" style={{ margin: '8px 0 0' }}>作用范围：{impact.scope_label}；回滚后线上打分立即切回旧版本，已生成的会员分层不会自动重算。</p>
          <div className="rollback-confirm">
            <Checkbox checked={ack} onChange={(checked) => setAck(checked === true)}>
              我已知悉影响范围，并确认在业务低峰期执行
            </Checkbox>
          </div>
        </div>
      ) : (
        <div className="rollback-impact" data-testid="rollback-impact-zero">
          <p style={{ margin: 0 }}>
            本次回滚不影响任何企业（涉及
            <span data-testid="affected-company-count">0</span>
            家企业、
            <span data-testid="affected-run-count">0</span>
            次校准运行），可直接确认。
          </p>
          <p className="rollback-impact__scope" style={{ margin: '8px 0 0' }}>作用范围：{impact.scope_label}；没有企业使用待回滚版本，因此无需勾选确认。</p>
        </div>
      )}
    </Dialog>
  );
}

