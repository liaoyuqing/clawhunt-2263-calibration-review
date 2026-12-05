import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, MessagePlugin, Skeleton } from 'tdesign-react';
import { AppShell } from '../components/AppShell';
import { ActionBar } from '../components/ActionBar';
import { WeightCompareTable } from '../components/WeightCompareTable';
import { DecileBar } from '../components/DecileBar';
import { ThresholdMatrix } from '../components/ThresholdMatrix';
import { ExposureTable, MatchMetrics } from '../components/MatchSection';
import { ShadowSection } from '../components/ShadowSection';
import {
  approveRun,
  createVersion,
  fetchRun,
  rollbackRun,
  startShadow,
  submitApproval,
  submitReview,
} from '../services/calibration';
import type { Account, RunDetail } from '../types';
import { formatDate, formatDateTime } from '../lib/format';

const TYPE_LABEL: Record<string, string> = {
  weight: '权重校准',
  match: '匹配校准',
  threshold: '阈值校准',
  shadow: '影子回放',
};

type SectionKey = 'health' | 'match' | 'shadow';

// 三个分区各自独立加载与失败：一块 500 不连坐其他两块，也不用一个 loading 盖全页。
export function SectionCard({
  title,
  desc,
  extra,
  testId,
  failed,
  onRetry,
  children,
}: {
  title: string;
  desc?: string;
  extra?: React.ReactNode;
  testId: string;
  failed?: boolean;
  onRetry?: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="card" data-testid={testId} id={testId}>
      <div className="card__head">
        <div className="card__title">
          {title}
          {desc ? <span className="card__desc">{desc}</span> : null}
        </div>
        {extra}
      </div>
      {failed ? (
        <div className="sec-error">
          <strong>该区块加载失败</strong>
          其他区块不受影响。
          {onRetry ? <div style={{ marginTop: 8 }}><Button size="small" variant="outline" onClick={onRetry}>重试</Button></div> : null}
        </div>
      ) : (
        children
      )}
    </section>
  );
}

export function RunDetailPage({ account }: { account: Account }) {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<RunDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<Record<SectionKey, boolean>>({ health: false, match: false, shadow: false });

  const load = useCallback(() => {
    setError(null);
    fetchRun(id, account)
      .then(setDetail)
      .catch((err: Error) => setError(err.message));
  }, [id, account]);

  useEffect(() => { load(); }, [load]);

  const retry = (key: SectionKey) => () => {
    setFailed((prev) => ({ ...prev, [key]: false }));
  };

  function refresh(patch: Partial<RunDetail>) {
    setDetail((prev) => (prev ? { ...prev, ...patch } : prev));
  }

  const onReview = async (payload: { conclusion: 'pass' | 'conditional' | 'reject'; note: string }) => {
    const record = await submitReview(id, account, payload);
    refresh({ review: record });
    MessagePlugin.success('复核结论已保存');
  };

  const actions = detail ? (
    <ActionBar
      detail={detail}
      account={account}
      onReview={onReview}
      onCreateVersion={async (label) => {
        const result = await createVersion(id, account, label);
        MessagePlugin.success(`已创建版本 ${result.version}`);
      }}
      onStartShadow={async () => {
        const next = await startShadow(id, account);
        refresh({ shadow: next.shadow });
        MessagePlugin.success('影子运行已启动');
      }}
      onSubmitApproval={async () => {
        const next = await submitApproval(id, account);
        refresh({ review: next.review });
        MessagePlugin.success('已提交审批');
      }}
      onApprove={async () => {
        const next = await approveRun(id, account);
        refresh({ review: next.review });
        MessagePlugin.success('审批已通过');
      }}
      onRollback={async (confirmation) => {
        await rollbackRun(id, account, confirmation);
        MessagePlugin.success('已提交回滚');
        load();
      }}
    />
  ) : null;

  return (
    <AppShell account={account}>
      <div className="page-head">
        <div>
          <p style={{ marginBottom: 4 }}>
            <Link to="/calibration/runs">校准运行</Link> / {detail ? detail.code : id}
          </p>
          <h1>{detail ? `${TYPE_LABEL[detail.type]} · ${detail.code}` : '校准运行详情'}</h1>
          {detail ? (
            <div className="kv" style={{ marginTop: 8 }}>
              <span>数据类型 <b>{detail.data_type}</b></span>
              <span>数据截止日 <b>{detail.data_cutoff}</b></span>
              <span>发起人 <b>{detail.initiator}</b></span>
              <span>发起时间 <b>{formatDateTime(detail.created_at)}</b></span>
            </div>
          ) : null}
        </div>
        <a
          className="no-print"
          href={`/calibration/runs/${id}/report`}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="open-report"
          style={{ border: '1px solid #0052d9', color: '#0052d9', borderRadius: 4, padding: '6px 14px', fontSize: 13, textDecoration: 'none', whiteSpace: 'nowrap' }}
        >
          在新标签页打开完整报告
        </a>
      </div>

      <div className="advisory" role="note" data-testid="advisory-banner">
        <span className="advisory__icon">!</span>
        <span>校准结果为建议，需人工复核后才能生效</span>
      </div>

      {error ? (
        <div className="card sec-error">
          <strong>运行详情加载失败</strong>
          {error}
          <div style={{ marginTop: 10 }}><Button size="small" variant="outline" onClick={load}>重试</Button></div>
        </div>
      ) : !detail ? (
        <div className="card"><Skeleton animation="gradient" rowCol={[1, 1, 1, 1, 1, 1]} /></div>
      ) : (
        <>
          <SectionCard
            testId="health-section"
            title="健康分区"
            desc="当前 vs 候选权重、十分位流失率、阈值推荐"
            extra={<span style={{ fontSize: 12, color: '#8a9099' }}>样本 2,700 家会员企业（虚构）</span>}
            failed={failed.health}
            onRetry={retry('health')}
          >
            <h3 style={{ fontSize: 13, margin: '4px 0 8px', color: '#5c6470' }}>当前与候选权重对比</h3>
            <WeightCompareTable rows={detail.health.weights} />
            <h3 style={{ fontSize: 13, margin: '20px 0 8px', color: '#5c6470' }}>十分位流失率</h3>
            <DecileBar rows={detail.health.deciles} />
            <h3 style={{ fontSize: 13, margin: '20px 0 8px', color: '#5c6470' }}>阈值推荐组合</h3>
            <ThresholdMatrix rows={detail.health.thresholds} />
          </SectionCard>

          <SectionCard
            testId="match-section"
            title="匹配区"
            desc={`NDCG@10 / Precision@${detail.match.k} / 供给覆盖率 / 基尼系数`}
            failed={failed.match}
            onRetry={retry('match')}
          >
            <MatchMetrics metrics={detail.match.metrics} />
            <h3 style={{ fontSize: 13, margin: '4px 0 8px', color: '#5c6470' }}>新会员曝光对比</h3>
            <ExposureTable rows={detail.match.exposure} />
          </SectionCard>

          <SectionCard
            testId="shadow-section"
            title="影子运行"
            desc="每日差异与剩余观察天数"
            failed={failed.shadow}
            onRetry={retry('shadow')}
          >
            <ShadowSection
              shadow={detail.shadow}
              canStart={detail.permissions.includes('shadow:start')}
              onStart={async () => {
                const next = await startShadow(id, account);
                refresh({ shadow: next.shadow });
              }}
            />
          </SectionCard>

          <SectionCard testId="action-section" title="操作" desc="按当前账号权限显示可执行动作">
            {actions}
            {detail.review.conclusion ? (
              <p style={{ fontSize: 12, color: '#5c6470', marginTop: 12 }}>
                当前复核记录：{detail.review.conclusion} · {detail.review.reviewer} · {detail.review.reviewed_at ? formatDateTime(detail.review.reviewed_at) : '—'}
              </p>
            ) : null}
          </SectionCard>
        </>
      )}

      <div style={{ fontSize: 12, color: '#8a9099' }}>
        页面展示的会员企业、权重与指标均为虚构演示数据，接口由本地 mock 提供；对接后端时替换 services 层即可。
        {detail ? ` 最后更新：${formatDate(detail.created_at)}` : ''}
        <span style={{ marginLeft: 8 }}>返回列表：</span>
        <a href="/calibration/runs" onClick={(event) => { event.preventDefault(); navigate('/calibration/runs'); }}>校准运行</a>
      </div>
    </AppShell>
  );
}
