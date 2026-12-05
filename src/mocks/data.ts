import type {
  AccountRecord,
  Capability,
  DecileRow,
  ExposureRow,
  MetricRow,
  ReviewRecord,
  RollbackImpact,
  RunDetailBase,
  RunListItem,
  RunType,
  ShadowPoint,
  ThresholdRow,
  WeightRow,
} from '../types';

// 能力只挂服务端的会话记录上（AccountRecord），不挂下发给前端的 Account：
// 前端能看到的只有 id / name / role，扒开 store 也读不到自己有没有 approve。
const ACCOUNT_RECORDS: AccountRecord[] = [
  {
    id: 'u-3001',
    name: '林可（算法运营）',
    role: 'reviewer',
    capabilities: ['review', 'version:create', 'shadow:start', 'submit', 'rollback'],
  },
  {
    id: 'u-3002',
    name: '周珩（校准负责人）',
    role: 'approver',
    capabilities: ['review', 'version:create', 'shadow:start', 'submit', 'approve', 'rollback'],
  },
  {
    id: 'u-3003',
    name: '许澄（风控复核）',
    role: 'viewer',
    capabilities: ['review'],
  },
];

const DEFAULT_RECORD = ACCOUNT_RECORDS[0];

const RUN_ROWS: RunListItem[] = [
  {
    id: 'run-1121',
    code: 'CAL-2026-1121',
    type: 'weight',
    data_type: '会员活跃度宽表',
    data_cutoff: '2026-11-20',
    status: 'succeeded',
    summary: { primary_label: 'AUC', primary_value: '0.742 → 0.761', secondary_label: 'KS', secondary_value: '0.318 → 0.336', delta: 0.019 },
    initiator: '林可',
    initiator_id: 'u-3001',
    created_at: '2026-11-23T10:12:00+08:00',
  },
  {
    id: 'run-1122',
    code: 'CAL-2026-1122',
    type: 'match',
    data_type: '资源对接行为日志',
    data_cutoff: '2026-11-21',
    status: 'succeeded',
    summary: { primary_label: 'NDCG@10', primary_value: '0.612 → 0.649', secondary_label: '覆盖率', secondary_value: '78.4% → 81.9%', delta: 0.037 },
    initiator: '周珩',
    initiator_id: 'u-3002',
    created_at: '2026-11-23T15:40:00+08:00',
  },
  {
    id: 'run-1123',
    code: 'CAL-2026-1123',
    type: 'threshold',
    data_type: '流失预警样本',
    data_cutoff: '2026-11-18',
    status: 'running',
    summary: { primary_label: '推荐阈值', primary_value: '0.42', secondary_label: '命中率', secondary_value: '63.5%', delta: 0 },
    initiator: '林可',
    initiator_id: 'u-3001',
    created_at: '2026-11-24T09:05:00+08:00',
  },
  {
    id: 'run-1124',
    code: 'CAL-2026-1124',
    type: 'shadow',
    data_type: '影子运行回放',
    data_cutoff: '2026-11-10',
    status: 'failed',
    summary: { primary_label: '平均绝对差', primary_value: '0.083', secondary_label: '前 10 重合率', secondary_value: '86.2%', delta: -0.004 },
    initiator: '许澄',
    initiator_id: 'u-3003',
    created_at: '2026-11-19T18:26:00+08:00',
  },
  {
    id: 'run-1125',
    code: 'CAL-2026-1125',
    type: 'weight',
    data_type: '会员活跃度宽表',
    data_cutoff: '2026-11-12',
    status: 'queued',
    summary: { primary_label: 'AUC', primary_value: '0.735 → 0.739', secondary_label: 'KS', secondary_value: '0.305 → 0.311', delta: 0.004 },
    initiator: '周珩',
    initiator_id: 'u-3002',
    created_at: '2026-11-25T08:30:00+08:00',
  },
  {
    id: 'run-1126',
    code: 'CAL-2026-1126',
    type: 'match',
    data_type: '商机流转记录',
    data_cutoff: '2026-11-23',
    status: 'succeeded',
    summary: { primary_label: 'NDCG@10', primary_value: '0.598 → 0.601', secondary_label: '覆盖率', secondary_value: '75.1% → 75.3%', delta: 0.003 },
    initiator: '林可',
    initiator_id: 'u-3001',
    created_at: '2026-11-25T13:02:00+08:00',
  },
];

const WEIGHTS: WeightRow[] = [
  { feature: 'recent_visit_days', label: '最近到访间隔', current_weight: 0.22, candidate_weight: 0.26, current_auc: 0.706, candidate_auc: 0.728, ci_low: 0.712, ci_high: 0.744, current_ks: 0.291, candidate_ks: 0.311 },
  { feature: 'resource_views_30d', label: '近 30 天资源浏览', current_weight: 0.18, candidate_weight: 0.2, current_auc: 0.719, candidate_auc: 0.734, ci_low: 0.718, ci_high: 0.75, current_ks: 0.298, candidate_ks: 0.316 },
  { feature: 'intro_success_rate', label: '引荐成功率', current_weight: 0.16, candidate_weight: 0.15, current_auc: 0.727, candidate_auc: 0.741, ci_low: 0.725, ci_high: 0.757, current_ks: 0.306, candidate_ks: 0.322 },
  { feature: 'event_attendance_90d', label: '近 90 天活动出席', current_weight: 0.14, candidate_weight: 0.13, current_auc: 0.731, candidate_auc: 0.744, ci_low: 0.729, ci_high: 0.76, current_ks: 0.31, candidate_ks: 0.327 },
  { feature: 'contract_renewal_gap', label: '续约间隔偏离', current_weight: 0.12, candidate_weight: 0.11, current_auc: 0.734, candidate_auc: 0.747, ci_low: 0.732, ci_high: 0.762, current_ks: 0.313, candidate_ks: 0.329 },
  { feature: 'profile_completeness', label: '资料完整度', current_weight: 0.1, candidate_weight: 0.08, current_auc: 0.737, candidate_auc: 0.752, ci_low: 0.738, ci_high: 0.766, current_ks: 0.315, candidate_ks: 0.331 },
  { feature: 'service_ticket_count', label: '服务工单数', current_weight: 0.08, candidate_weight: 0.07, current_auc: 0.739, candidate_auc: 0.757, ci_low: 0.741, ci_high: 0.769, current_ks: 0.317, candidate_ks: 0.334 },
];

const DECILES: DecileRow[] = [
  { decile: 'D1', range: '0.00-0.10', sample: 318, current_rate: 0.412, candidate_rate: 0.435 },
  { decile: 'D2', range: '0.10-0.20', sample: 305, current_rate: 0.357, candidate_rate: 0.372 },
  { decile: 'D3', range: '0.20-0.30', sample: 297, current_rate: 0.301, candidate_rate: 0.318 },
  { decile: 'D4', range: '0.30-0.40', sample: 284, current_rate: 0.246, candidate_rate: 0.262 },
  { decile: 'D5', range: '0.40-0.50', sample: 276, current_rate: 0.198, candidate_rate: 0.207 },
  { decile: 'D6', range: '0.50-0.60', sample: 268, current_rate: 0.152, candidate_rate: 0.161 },
  { decile: 'D7', range: '0.60-0.70', sample: 259, current_rate: 0.114, candidate_rate: 0.118 },
  { decile: 'D8', range: '0.70-0.80', sample: 243, current_rate: 0.081, candidate_rate: 0.079 },
  { decile: 'D9', range: '0.80-0.90', sample: 231, current_rate: 0.052, candidate_rate: 0.049 },
  { decile: 'D10', range: '0.90-1.00', sample: 219, current_rate: 0.027, candidate_rate: 0.024 },
];

const THRESHOLDS: ThresholdRow[] = [
  { plan: 'A 保守', threshold: 0.34, coverage: 0.62, expected_pass_rate: 0.881, risk: 'low', note: '召回偏低，适合季度复评窗口' },
  { plan: 'B 均衡（推荐）', threshold: 0.42, coverage: 0.486, expected_pass_rate: 0.834, risk: 'medium', note: '与当前业务口径差异最小' },
  { plan: 'C 积极', threshold: 0.51, coverage: 0.352, expected_pass_rate: 0.772, risk: 'high', note: '需先完成影子运行' },
];

const METRICS: MetricRow[] = [
  { key: 'ndcg10', label: 'NDCG@10', current: 0.612, candidate: 0.649, format: 'ratio', higher_is_better: true },
  { key: 'precision_k', label: 'Precision@10', current: 0.531, candidate: 0.548, format: 'ratio', higher_is_better: true },
  { key: 'supply_coverage', label: '供给覆盖率', current: 0.784, candidate: 0.819, format: 'percent', higher_is_better: true },
  { key: 'gini', label: '基尼系数', current: 0.362, candidate: 0.341, format: 'index', higher_is_better: false },
];

const EXPOSURE: ExposureRow[] = [
  { segment: '老会员', impressions: 48260, click_rate: 0.121, conversion_rate: 0.038, delta: 0.004 },
  { segment: '新会员', impressions: 12740, click_rate: 0.096, conversion_rate: 0.027, delta: 0.011 },
];

function shadowDaily(): ShadowPoint[] {
  const points: ShadowPoint[] = [];
  for (let i = 0; i < 9; i += 1) {
    const day = 21 + i;
    points.push({
      date: `2026-11-${String(day).padStart(2, '0')}`,
      mean_abs_diff: Number((0.061 + i * 0.004 - (i % 3) * 0.002).toFixed(3)),
      status_change_ratio: Number((0.128 - i * 0.006 + (i % 2) * 0.003).toFixed(3)),
      top10_overlap: Number((0.842 + i * 0.007 - (i % 4) * 0.002).toFixed(3)),
    });
  }
  return points;
}

const REVIEW: ReviewRecord = {
  conclusion: null,
  note: '',
  reviewer: null,
  reviewed_at: null,
};

// mock 服务端持有的完整详情：不含任何账号相关字段，能力在返回前才被裁剪出来。
function buildDetail(item: RunListItem, granularity: number): RunDetailBase {
  return {
    ...item,
    health: {
      weights: WEIGHTS.map((row) => ({
        ...row,
        current_weight: Number(row.current_weight.toFixed(2)),
        candidate_weight: Number((row.candidate_weight + granularity * 0.002).toFixed(2)),
      })),
      deciles: DECILES,
      thresholds: THRESHOLDS,
    },
    match: { metrics: METRICS, exposure: EXPOSURE, k: 10 },
    shadow: {
      status: item.id === 'run-1123' ? 'not_started' : 'running',
      started_at: '2026-11-21T00:00:00+08:00',
      total_days: 14,
      remaining_days: 5,
      daily: shadowDaily(),
    },
    review: REVIEW,
  };
}

const DETAILS: Record<string, RunDetailBase> = Object.fromEntries(
  RUN_ROWS.map((item, index) => [item.id, buildDetail(item, index)]),
);

// 只有已经产出过权重版本的运行才有「可回滚对象」，才有影响面；
// 排队中或失败的运行没有可回滚的版本，影响面查不到，弹窗与服务层都据此拒绝执行。
const ROLLBACK_IMPACT: Record<string, RollbackImpact> = {};
for (const item of RUN_ROWS) {
  if (item.status !== 'succeeded') continue;
  ROLLBACK_IMPACT[item.id] = {
    run_id: item.id,
    affected_company_count: 37,
    affected_run_count: 4,
    scope_label: '企业健康分权重（全域）',
  };
}

export type { RunType, Capability };

export const mocks = {
  accounts: ACCOUNT_RECORDS,
  defaultAccount: DEFAULT_RECORD,
  runs: RUN_ROWS,
  details: DETAILS,
  rollbackImpact: ROLLBACK_IMPACT,
};
