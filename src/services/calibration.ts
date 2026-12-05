import { mocks } from '../mocks/data';
import type {
  Account,
  Capability,
  ReviewRecord,
  RollbackImpact,
  RunDetail,
  RunListItem,
  RunStatus,
  RunType,
} from '../types';

export interface RunFilters {
  type?: RunType | 'all';
  dataType?: string;
  status?: RunStatus | 'all';
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
}

export interface RunPage {
  items: RunListItem[];
  total: number;
  page: number;
  pageSize: number;
}

const LATENCY = 90;

function delay<T>(value: T, ms = LATENCY): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

function slice<T>(source: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize;
  return source.slice(start, start + pageSize);
}

export function fetchRuns(filters: RunFilters): Promise<RunPage> {
  const filtered = mocks.runs.filter((item) => {
    if (filters.type && filters.type !== 'all' && item.type !== filters.type) return false;
    if (filters.dataType && item.data_type !== filters.dataType) return false;
    if (filters.status && filters.status !== 'all' && item.status !== filters.status) return false;
    if (filters.from && item.data_cutoff < filters.from) return false;
    if (filters.to && item.data_cutoff > filters.to) return false;
    return true;
  });
  return delay({
    items: slice(filtered, filters.page, filters.pageSize),
    total: filtered.length,
    page: filters.page,
    pageSize: filters.pageSize,
  });
}

export function listDataTypes(): string[] {
  return Array.from(new Set(mocks.runs.map((item) => item.data_type)));
}

function withPermissions(detail: RunDetail, account: Account): RunDetail {
  return { ...detail, permissions: account.permissions };
}

export async function fetchRun(id: string, account: Account): Promise<RunDetail> {
  const detail = mocks.details[id];
  if (!detail) throw new Error(`运行 ${id} 不存在`);
  return delay(withPermissions(detail, account));
}

export function fetchRollbackImpact(id: string): Promise<RollbackImpact> {
  const impact = mocks.rollbackImpact[id];
  if (!impact) return Promise.reject(new Error('影响范围评估失败：运行不存在'));
  return delay(impact, 60);
}

function requireCapability(account: Account, capability: Capability): void {
  if (!account.permissions.includes(capability)) {
    throw new Error(`403 无权限执行 ${capability}`);
  }
}

export async function submitReview(
  id: string,
  account: Account,
  payload: Pick<ReviewRecord, 'conclusion' | 'note'>,
): Promise<ReviewRecord> {
  requireCapability(account, 'review');
  const detail = mocks.details[id];
  if (!detail) throw new Error('运行不存在');
  const record: ReviewRecord = {
    conclusion: payload.conclusion,
    note: payload.note,
    reviewer: account.name,
    reviewed_at: new Date().toISOString(),
  };
  detail.review = record;
  return delay(record);
}

export async function createVersion(id: string, account: Account, label: string): Promise<{ version: string }> {
  requireCapability(account, 'version:create');
  const detail = mocks.details[id];
  if (!detail) throw new Error('运行不存在');
  return delay({ version: label });
}

export async function startShadow(id: string, account: Account): Promise<RunDetail> {
  requireCapability(account, 'shadow:start');
  const detail = mocks.details[id];
  if (!detail) throw new Error('运行不存在');
  detail.shadow = { ...detail.shadow, status: 'running', remaining_days: detail.shadow.total_days };
  return delay(detail);
}

export async function submitApproval(id: string, account: Account): Promise<RunDetail> {
  requireCapability(account, 'submit');
  const detail = mocks.details[id];
  if (!detail) throw new Error('运行不存在');
  return delay(detail);
}

export async function approveRun(id: string, account: Account): Promise<RunDetail> {
  requireCapability(account, 'approve');
  const detail = mocks.details[id];
  if (!detail) throw new Error('运行不存在');
  return delay(detail);
}

export async function rollbackRun(id: string, account: Account): Promise<RunDetail> {
  requireCapability(account, 'rollback');
  const detail = mocks.details[id];
  if (!detail) throw new Error('运行不存在');
  return delay(detail);
}

