import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Input, Select } from 'tdesign-react';
import { AppShell } from '../components/AppShell';
import { RunTable, summaryCountText } from '../components/RunTable';
import { fetchRuns, listDataTypes, type RunPage } from '../services/calibration';
import type { Account, RunStatus, RunType } from '../types';

const TYPE_OPTIONS: { label: string; value: RunType | 'all' }[] = [
  { label: '全部类型', value: 'all' },
  { label: '权重校准', value: 'weight' },
  { label: '匹配校准', value: 'match' },
  { label: '阈值校准', value: 'threshold' },
  { label: '影子回放', value: 'shadow' },
];

const STATUS_OPTIONS: { label: string; value: RunStatus | 'all' }[] = [
  { label: '全部状态', value: 'all' },
  { label: '排队中', value: 'queued' },
  { label: '运行中', value: 'running' },
  { label: '已完成', value: 'succeeded' },
  { label: '失败', value: 'failed' },
];

const PAGE_SIZE = 5;

export function RunListPage({ account }: { account: Account }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState<RunPage | null>(null);
  const [loading, setLoading] = useState(true);

  const type = (params.get('type') ?? 'all') as RunType | 'all';
  const status = (params.get('status') ?? 'all') as RunStatus | 'all';
  const dataType = params.get('data_type') ?? '';
  const pageNo = Number(params.get('page') ?? '1');

  const dataTypes = useMemo(() => listDataTypes(), []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchRuns({ type, status, dataType, page: pageNo, pageSize: PAGE_SIZE })
      .then((data) => { if (alive) setPage(data); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [type, status, dataType, pageNo]);

  function patch(next: Record<string, string>) {
    const merged = new URLSearchParams(params);
    Object.entries(next).forEach(([key, value]) => {
      if (!value || value === 'all') merged.delete(key);
      else merged.set(key, value);
    });
    if (!('page' in next)) merged.delete('page');
    setParams(merged, { replace: true });
  }

  return (
    <AppShell account={account}>
      <div className="page-head">
        <div>
          <h1>校准运行</h1>
          <p>健康分权重、匹配策略、阈值与影子回放的校准记录。结果为建议，需人工复核后才能生效。</p>
        </div>
        <Button theme="primary" variant="outline">新建校准运行</Button>
      </div>

      <div className="card" data-testid="run-list-card">
        <div className="filter-bar">
          <span className="filter-bar__label">类型</span>
          <Select value={type} options={TYPE_OPTIONS} onChange={(value) => patch({ type: String(value) })} style={{ width: 132 }} />
          <span className="filter-bar__label">数据类型</span>
          <Select
            value={dataType}
            options={[{ label: '全部数据类型', value: '' }, ...dataTypes.map((item) => ({ label: item, value: item }))]}
            onChange={(value) => patch({ data_type: String(value) })}
            style={{ width: 180 }}
          />
          <span className="filter-bar__label">状态</span>
          <Select value={status} options={STATUS_OPTIONS} onChange={(value) => patch({ status: String(value) })} style={{ width: 124 }} />
          <span className="filter-bar__label">数据截止日</span>
          <Input
            value={params.get('from') ?? ''}
            placeholder="起始 YYYY-MM-DD"
            style={{ width: 138 }}
            onChange={(value) => patch({ from: value })}
          />
          <Input
            value={params.get('to') ?? ''}
            placeholder="结束 YYYY-MM-DD"
            style={{ width: 138 }}
            onChange={(value) => patch({ to: value })}
          />
        </div>
        <div style={{ fontSize: 12, color: '#8a9099', marginBottom: 8 }} data-testid="run-list-count">
          {page ? summaryCountText(page.total) : '加载中…'}
        </div>
        <RunTable
          rows={page?.items ?? []}
          total={page?.total ?? 0}
          page={pageNo}
          pageSize={PAGE_SIZE}
          loading={loading}
          onPageChange={(next) => patch({ page: String(next) })}
          onOpen={(id) => navigate(`/calibration/runs/${id}`)}
        />
      </div>
    </AppShell>
  );
}

