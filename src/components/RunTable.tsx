import { Table } from 'tdesign-react';
import type { PrimaryTableCol } from 'tdesign-react';
import type { RunListItem, RunStatus, RunType } from '../types';
import { daysBetween, formatDateTime, formatInt, formatSigned } from '../lib/format';

const TYPE_LABEL: Record<RunType, string> = {
  weight: '权重校准',
  match: '匹配校准',
  threshold: '阈值校准',
  shadow: '影子回放',
};

const STATUS_LABEL: Record<RunStatus, string> = {
  queued: '排队中',
  running: '运行中',
  succeeded: '已完成',
  failed: '失败',
};

const STATUS_COLOR: Record<RunStatus, string> = {
  queued: '#8a9099',
  running: '#0052d9',
  succeeded: '#2ba471',
  failed: '#d54941',
};

export const STALE_DAYS = 7;

interface RunTableProps {
  rows: RunListItem[];
  total: number;
  page: number;
  pageSize: number;
  loading?: boolean;
  onPageChange: (page: number) => void;
  onOpen: (id: string) => void;
}

export function RunTable({ rows, total, page, pageSize, loading, onPageChange, onOpen }: RunTableProps) {
  const columns: PrimaryTableCol<RunListItem>[] = [
    {
      colKey: 'code',
      title: '运行编号',
      width: 148,
      cell: ({ row }) => (
        <a href={`/calibration/runs/${row.id}`} onClick={(event) => { event.preventDefault(); onOpen(row.id); }}>
          {row.code}
        </a>
      ),
    },
    { colKey: 'type', title: '类型', width: 104, cell: ({ row }) => TYPE_LABEL[row.type] },
    { colKey: 'data_type', title: '数据类型', width: 150, ellipsis: true },
    {
      colKey: 'data_cutoff',
      title: '数据截止日',
      width: 150,
      cell: ({ row }) => {
        const stale = daysBetween(row.data_cutoff) > STALE_DAYS;
        return (
          <span>
            {row.data_cutoff}
            {stale ? <span className="stale-flag" title="数据截止日距今天数超过 7 天">数据偏旧</span> : null}
          </span>
        );
      },
    },
    {
      colKey: 'status',
      title: '状态',
      width: 100,
      cell: ({ row }) => (
        <span>
          <i className="status-dot" style={{ background: STATUS_COLOR[row.status] }} />
          {STATUS_LABEL[row.status]}
        </span>
      ),
    },
    {
      colKey: 'summary',
      title: '关键指标摘要',
      width: 250,
      cell: ({ row }) => (
        <div className="summary-cell">
          <span><em>{row.summary.primary_label}</em> <b>{row.summary.primary_value}</b></span>
          <span><em>{row.summary.secondary_label}</em> <b>{row.summary.secondary_value}</b> <em>Δ {formatSigned(row.summary.delta)}</em></span>
        </div>
      ),
    },
    { colKey: 'initiator', title: '发起人', width: 96 },
    { colKey: 'created_at', title: '发起时间', width: 150, cell: ({ row }) => formatDateTime(row.created_at) },
  ];

  return (
    <Table<RunListItem>
      rowKey="id"
      data={rows}
      columns={columns}
      loading={loading}
      hover
      stripe={false}
      pagination={{
        current: page,
        pageSize,
        total,
        showJumper: false,
        pageSizeOptions: [5, 10, 20],
      }}
      onPageChange={(info) => onPageChange(info.current)}
    />
  );
}

export function summaryCountText(total: number): string {
  return `共 ${formatInt(total)} 条运行记录`;
}

