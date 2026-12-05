import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { WeightCompareTable } from '../components/WeightCompareTable';
import { DecileBar } from '../components/DecileBar';
import { ThresholdMatrix } from '../components/ThresholdMatrix';
import { ExposureTable, MatchMetrics } from '../components/MatchSection';
import { ShadowSection } from '../components/ShadowSection';
import { fetchRun } from '../services/calibration';
import type { Account, RunDetail } from '../types';
import { formatDateTime } from '../lib/format';

// 完整报告走独立路由：不带左侧导航，自带打印样式，便于直接打印或另存 PDF。
export function RunReportPage({ account }: { account: Account }) {
  const { id = '' } = useParams();
  const [detail, setDetail] = useState<RunDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRun(id, account).then(setDetail).catch((err: Error) => setError(err.message));
  }, [id, account]);

  if (error) {
    return <div className="report-page"><h1>报告加载失败</h1><p>{error}</p></div>;
  }
  if (!detail) {
    return <div className="report-page"><p>正在生成报告…</p></div>;
  }

  return (
    <div className="report-page" data-testid="report-page">
      <h1>校准结果完整报告 · {detail.code}</h1>
      <div className="report-meta">
        数据类型 {detail.data_type} · 数据截止日 {detail.data_cutoff} · 发起人 {detail.initiator} · 发起时间 {formatDateTime(detail.created_at)}
        <br />
        本报告为建议性结果，需人工复核后才能生效；指标均由本地 mock 数据生成，仅用于界面演示。
      </div>

      <h2>一、健康分区</h2>
      <WeightCompareTable rows={detail.health.weights} />
      <h3>十分位流失率</h3>
      <DecileBar rows={detail.health.deciles} />
      <h3>阈值推荐组合</h3>
      <ThresholdMatrix rows={detail.health.thresholds} />

      <h2>二、匹配区</h2>
      <MatchMetrics metrics={detail.match.metrics} />
      <ExposureTable rows={detail.match.exposure} />

      <h2>三、影子运行</h2>
      <ShadowSection shadow={detail.shadow} />

      <h2>四、复核记录</h2>
      <p style={{ fontSize: 13 }}>
        结论：{detail.review.conclusion ?? '尚未复核'} · 复核人：{detail.review.reviewer ?? '—'} ·
        复核时间：{detail.review.reviewed_at ? formatDateTime(detail.review.reviewed_at) : '—'}
      </p>

      <p className="no-print" style={{ marginTop: 28, fontSize: 12, color: '#8a9099' }}>
        打印本页可直接另存为 PDF；图表在打印时按页宽缩放。
      </p>
    </div>
  );
}

