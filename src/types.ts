export type RunType = 'weight' | 'match' | 'threshold' | 'shadow';
export type RunStatus = 'queued' | 'running' | 'succeeded' | 'failed';
export type Capability =
  | 'review'
  | 'version:create'
  | 'shadow:start'
  | 'submit'
  | 'approve'
  | 'rollback';

export interface RunSummary {
  primary_label: string;
  primary_value: string;
  secondary_label: string;
  secondary_value: string;
  delta: number;
}

export interface RunListItem {
  id: string;
  code: string;
  type: RunType;
  data_type: string;
  data_cutoff: string;
  status: RunStatus;
  summary: RunSummary;
  initiator: string;
  initiator_id: string;
  created_at: string;
}

export interface WeightRow {
  feature: string;
  label: string;
  current_weight: number;
  candidate_weight: number;
  current_auc: number;
  candidate_auc: number;
  ci_low: number;
  ci_high: number;
  current_ks: number;
  candidate_ks: number;
}

export interface DecileRow {
  decile: string;
  range: string;
  sample: number;
  current_rate: number;
  candidate_rate: number;
}

export interface ThresholdRow {
  plan: string;
  threshold: number;
  coverage: number;
  expected_pass_rate: number;
  risk: 'low' | 'medium' | 'high';
  note: string;
}

export interface MetricRow {
  key: string;
  label: string;
  current: number;
  candidate: number;
  format: 'ratio' | 'percent' | 'index';
  higher_is_better: boolean;
}

export interface ExposureRow {
  segment: '老会员' | '新会员';
  impressions: number;
  click_rate: number;
  conversion_rate: number;
  delta: number;
}

export interface ShadowPoint {
  date: string;
  mean_abs_diff: number;
  status_change_ratio: number;
  top10_overlap: number;
}

export interface ShadowState {
  status: 'not_started' | 'running' | 'finished';
  started_at: string | null;
  total_days: number;
  remaining_days: number;
  daily: ShadowPoint[];
}

export interface ReviewRecord {
  conclusion: 'pass' | 'conditional' | 'reject' | null;
  note: string;
  reviewer: string | null;
  reviewed_at: string | null;
}

// 服务端裁剪后的动作矩阵：只回答「这个账号在这条运行上能做哪几件事」。
// 未通过裁剪的动作是 false，前端拿不到「你不该有」的能力名，也无从推断。
export interface RunActions {
  review: boolean;
  version: boolean;
  shadow: boolean;
  submit: boolean;
  approve: boolean;
  rollback: boolean;
}

export interface RunDetail extends RunListItem {
  actions: RunActions;
  health: { weights: WeightRow[]; deciles: DecileRow[]; thresholds: ThresholdRow[] };
  match: { metrics: MetricRow[]; exposure: ExposureRow[]; k: number };
  shadow: ShadowState;
  review: ReviewRecord;
}

export type RunDetailBase = Omit<RunDetail, 'actions'>;

export interface RollbackImpact {
  run_id: string;
  affected_company_count: number;
  affected_run_count: number;
  scope_label: string;
}

export interface RollbackConfirmation {
  acknowledged: boolean;
  impact_company_count: number;
}

// 前端只拿得到身份三件套：能力不进前端状态，避免“能读到自己没有的能力”。
export interface Account {
  id: string;
  name: string;
  role: string;
}

// 服务端会话记录：能力只存在于 mock 服务层（src/services），不随账号对象下发。
export interface AccountRecord extends Account {
  capabilities: Capability[];
}