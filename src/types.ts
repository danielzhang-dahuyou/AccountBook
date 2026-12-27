export type EntryType = 'expense' | 'income';

export interface Entry {
  id: string;
  date: string;
  amountCents: number;
  type: EntryType;
  category: string;
  note: string;
  createdAt: number;
  updatedAt: number;
  deleted: 0 | 1;
  deviceId: string;
}

export interface Settings {
  key: 'main';
  owner: string;
  repo: string;
  branch: string;
  token: string;
  deviceId: string;
  autoSync: boolean;
}

export interface SyncMeta {
  key: 'main';
  lastSyncAt: number;
  blobSha: Record<string, string>;
  lastError: string;
}

export interface ConflictRecord {
  key: string;
  entryId: string;
  detectedAt: number;
  localUpdatedAt: number;
  remoteUpdatedAt: number;
  winnerUpdatedAt: number;
}

export const EXPENSE_CATEGORIES = [
  '餐饮', '交通', '购物', '居住', '日用', '娱乐', '医疗', '学习', '人情', '其他',
] as const;

export const INCOME_CATEGORIES = [
  '工资', '奖金', '兼职', '理财', '报销', '红包', '其他',
] as const;

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function todayISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

export function vaultPath(month: string): string {
  const [year, mm] = month.split('-');
  return `data/${year}/${mm}.jsonl`;
}

export function formatMoney(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}¥${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export function parseYuanToCents(input: string): number | null {
  const text = input.trim().replace(/[¥￥,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const [yuan, frac = ''] = text.split('.');
  const cents = Number(yuan) * 100 + Number(frac.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}
