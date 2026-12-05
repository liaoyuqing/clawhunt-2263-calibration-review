import { mocks } from '../mocks/data';
import type { Account } from '../types';

const STORAGE_KEY = 'calibration:account';

export function listAccounts(): Account[] {
  return mocks.accounts;
}

export function resolveAccount(search: string, storage?: Pick<Storage, 'getItem'>): Account {
  const params = new URLSearchParams(search);
  const fromQuery = params.get('as');
  const fromStorage = storage ? storage.getItem(STORAGE_KEY) : null;
  const id = fromQuery ?? fromStorage ?? mocks.defaultAccount.id;
  return mocks.accounts.find((item) => item.id === id) ?? mocks.defaultAccount;
}

export function rememberAccount(id: string, storage: Pick<Storage, 'setItem'>): void {
  storage.setItem(STORAGE_KEY, id);
}

export function currentAccount(): Account {
  const storage = typeof window === 'undefined' ? undefined : window.localStorage;
  return resolveAccount(typeof window === 'undefined' ? '' : window.location.search, storage);
}

export function hasCapability(account: Account, capability: string): boolean {
  return account.permissions.includes(capability as Account['permissions'][number]);
}

