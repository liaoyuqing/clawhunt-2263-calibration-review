import { useState } from 'react';
import { Button, Checkbox, MessagePlugin, Radio, RadioGroup, Textarea } from 'tdesign-react';
import type { ReviewRecord } from '../types';

export type Conclusion = NonNullable<ReviewRecord['conclusion']>;

export const CONCLUSION_OPTIONS: { value: Conclusion; label: string }[] = [
  { value: 'pass', label: '通过' },
  { value: 'conditional', label: '有条件通过' },
  { value: 'reject', label: '不通过' },
];

export function validateReview(conclusion: Conclusion | null, note: string): string | null {
  if (!conclusion) return '请选择复核结论';
  if (conclusion !== 'pass') {
    const length = note.trim().length;
    if (length < 10) return '结论说明至少 10 个字';
    if (length > 500) return '结论说明不超过 500 个字';
  }
  return null;
}

interface ReviewFormProps {
  runId: string;
  onSubmit: (payload: { conclusion: Conclusion; note: string }) => Promise<void>;
}

export function ReviewConclusionForm({ runId, onSubmit }: ReviewFormProps) {
  const [conclusion, setConclusion] = useState<Conclusion | null>(null);
  const [note, setNote] = useState('');
  const [ack, setAck] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit() {
    const message = validateReview(conclusion, note);
    if (message || !conclusion) {
      setError(message);
      return;
    }
    if (!ack) {
      setError('请先勾选已核对四个区块的指标');
      return;
    }
    setError(null);
    setPending(true);
    try {
      await onSubmit({ conclusion, note: note.trim() });
      MessagePlugin.success(`复核结论已保存，运行 ${runId}`);
    } catch (err) {
      MessagePlugin.error((err as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div data-testid="review-form">
      <div className="form-row">
        <div className="form-row__label">复核结论</div>
        <RadioGroup value={conclusion ?? ''} onChange={(value) => setConclusion(value as Conclusion)}>
          {CONCLUSION_OPTIONS.map((item) => (
            <Radio key={item.value} value={item.value}>{item.label}</Radio>
          ))}
        </RadioGroup>
      </div>
      <div className="form-row">
        <div className="form-row__label">结论说明（不通过 / 有条件通过时必填，10–500 字）</div>
        <Textarea value={note} onChange={(value) => setNote(value)} maxlength={500} placeholder="说明判断依据、需要补充的证据或复核条件" autosize={{ minRows: 3, maxRows: 6 }} />
        <div style={{ fontSize: 12, color: '#8a9099', marginTop: 4 }}>{note.trim().length} / 500</div>
      </div>
      <Checkbox checked={ack} onChange={(checked) => setAck(checked === true)}>我已核对健康、匹配、影子运行三个分区的指标</Checkbox>
      {error ? <div className="form-error">{error}</div> : null}
      <div style={{ marginTop: 14 }}>
        <Button theme="primary" loading={pending} onClick={handleSubmit} data-testid="review-submit">保存复核结论</Button>
      </div>
    </div>
  );
}

