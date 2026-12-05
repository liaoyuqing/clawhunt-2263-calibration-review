import { mocks } from '../mocks/data';
import type { Account, AccountRecord, Capability } from '../types';

const STORAGE_KEY = 'calibration:account';

// 这是 mock 的“服务端会话仓库”。对前端只投影身份三件套（id/name/role），
// 能力留在本文件内部，由服务层的动作裁剪函数消费，不下发给页面状态。
function toAccount(record: AccountRecord): Account {
  return { id: record.id, name: record.name, role: record.role };
}

export function listAccounts(): Account[] {
  return mocks.accounts.map(toAccount);
}

export function resolveAccount(search: string, storage?: Pick<Storage, 'getItem'>): Account {
  const params = new URLSearchParams(search);
  const fromQuery = params.get('as');
  const fromStorage = storage ? storage.getItem(STORAGE_KEY) : null;
  const id = fromQuery ?? fromStorage ?? mocks.defaultAccount.id;
  const record = mocks.accounts.find((item) => item.id === id) ?? mocks.defaultAccount;
  return toAccount(record);
}

export function rememberAccount(id: string, storage: Pick<Storage, 'setItem'>): void {
  storage.setItem(STORAGE_KEY, id);
}

export function currentAccount(): Account {
  const storage = typeof window === 'undefined' ? undefined : window.localStorage;
  return resolveAccount(typeof window === 'undefined' ? '' : window.location.search, storage);
}

// 服务层内部使用：按账号 id 取回它的能力集。页面永远拿不到这个函数的结果。
export function capabilitiesOf(accountId: string): Capability[] {
  const record = mocks.accounts.find((item) => item.id === accountId);
  return record ? record.capabilities : [];
}
