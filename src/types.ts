export type EntryType = 'expense' | 'income';
export type SubCycle = 'month' | 'quarter' | 'year';
export type ThemeMode = 'auto' | 'light' | 'dark';
export type PeriodView = 'month' | 'year';

export interface Period {
  view: PeriodView;
  year: number;
  month: string; // YYYY-MM
}

export function entryInPeriod(date: string, period: Period): boolean {
  return period.view === 'year'
    ? date.startsWith(`${period.year}-`)
    : monthKey(date) === period.month;
}

export function periodShort(period: Period): string {
  return period.view === 'year' ? `${period.year}年` : `${Number(period.month.slice(5))}月`;
}

export function shiftPeriodMonth(period: Period, step: number): Period {
  const [y, m] = period.month.split('-').map(Number);
  const t = y * 12 + (m - 1) + step;
  const ny = Math.floor(t / 12);
  const nm = ((t % 12) + 12) % 12 + 1;
  if (ny < 2000 || ny > 2100) return period;
  return {
    ...period,
    year: ny,
    month: `${ny}-${String(nm).padStart(2, '0')}`,
  };
}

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
  tag?: string;
  subscriptionId?: string;
}

export interface CustomCategory {
  name: string;
  color: string;
  /** 图标 key，缺省兼容旧数据（显示默认星标） */
  icon?: string;
  updatedAt: number;
  deleted: 0 | 1;
}

export interface Subscription {
  id: string;
  name: string;
  amountCents: number;
  cycle: SubCycle;
  category: string;
  nextDue: string;
  /** 可选的最后一次扣费日；超过后不再自动记账 */
  endDate?: string;
  active: boolean;
  note: string;
  createdAt: number;
  updatedAt: number;
  deleted: 0 | 1;
}

export interface BudgetItem {
  /** '*' 表示月度总预算，其余为支出分类名 */
  category: string;
  limitCents: number;
  updatedAt: number;
  deleted: 0 | 1;
}

export const TOTAL_BUDGET = '*';

export interface LedgerConfig {
  categories: CustomCategory[];
  subscriptions: Subscription[];
  budgets: BudgetItem[];
}

/** 订阅是否已走完终止日期（下次扣费日已超过终止日期） */
export function subEnded(s: Subscription): boolean {
  return typeof s.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.endDate) && s.nextDue > s.endDate;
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

export interface UiPrefs {
  key: 'ui';
  fabPos: { x: number; y: number } | null;
  theme: ThemeMode;
  periodView?: PeriodView;
  periodYear?: number;
  periodMonth?: string;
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

export const ENTRY_TAGS = ['', '必需', '报销', '临时'] as const;

export const CATEGORY_PALETTE = [
  '#3d5aa6', '#c85a44', '#7a5ba8', '#c98a2e', '#4f7f96',
  '#b5657c', '#6b7f5e', '#8d7355', '#5a6288', '#a06a4a',
] as const;

export const DEFAULT_CATEGORY_COLORS: Record<string, string> = Object.fromEntries(
  [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].map((c, i) => [
    c,
    CATEGORY_PALETTE[i % CATEGORY_PALETTE.length],
  ]),
);

export function categoryColor(name: string, custom: CustomCategory[] = []): string {
  return (
    DEFAULT_CATEGORY_COLORS[name] ??
    custom.find((c) => c.name === name && c.deleted === 0)?.color ??
    '#999ba8'
  );
}

export function allCategories(custom: CustomCategory[], type?: EntryType): string[] {
  const base = type === 'income' ? INCOME_CATEGORIES : type === 'expense' ? EXPENSE_CATEGORIES : [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];
  const extras = custom.filter((c) => c.deleted === 0).map((c) => c.name);
  return [...new Set([...base, ...extras])];
}

export function cycleMonths(cycle: SubCycle): number {
  return cycle === 'year' ? 12 : cycle === 'quarter' ? 3 : 1;
}

export function cycleLabel(cycle: SubCycle): string {
  return cycle === 'year' ? '每年' : cycle === 'quarter' ? '每季' : '每月';
}

export function addMonths(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const total = m - 1 + months;
  const ny = y + Math.floor(total / 12);
  const nm = ((total % 12) + 12) % 12 + 1;
  const maxDay = new Date(ny, nm, 0).getDate();
  return `${ny}-${String(nm).padStart(2, '0')}-${String(Math.min(d, maxDay)).padStart(2, '0')}`;
}

export function daysBetween(fromISO: string, toISO: string): number {
  return Math.round(
    (new Date(`${toISO}T00:00:00`).getTime() - new Date(`${fromISO}T00:00:00`).getTime()) /
      86400000,
  );
}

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

export type AmountParseResult =
  | { ok: true; cents: number; hasOp: boolean }
  | { ok: false; empty?: boolean; error: string };

/**
 * 金额算式求值：支持 + − × ÷ 与括号，按标准优先级，结果为整数分。
 * 用递归下降解析而非 eval，仅放行数字与运算符，防止任意代码执行。
 */
export function evalAmountExpr(raw: string): AmountParseResult {
  const s = raw
    .trim()
    .replace(/[¥￥,\s]/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/＋/g, '+')
    .replace(/[－—]/g, '-');
  if (!s) return { ok: false, empty: true, error: '请输入金额' };
  if (s.length > 60 || !/^[0-9+\-*/().]+$/.test(s)) {
    return { ok: false, error: '只能输入数字与 + − × ÷ ( )' };
  }
  if (/[+\-*/]{2}|[+\-*/]\)|\(\)/.test(s)) {
    return { ok: false, error: '请检查运算符是否完整' };
  }
  let i = 0;
  try {
    const num = (): number => {
      const start = i;
      let dots = 0;
      while (i < s.length && /[0-9.]/.test(s[i])) {
        if (s[i] === '.' && ++dots > 1) throw new Error('小数点过多');
        i++;
      }
      const token = s.slice(start, i);
      if (!token || token === '.' || !/^\d+(\.\d+)?$/.test(token)) {
        throw new Error('数字格式有误');
      }
      return Number(token);
    };
    const factor = (): number => {
      if (s[i] === '+') { i++; return factor(); }
      if (s[i] === '-') { i++; return -factor(); }
      if (s[i] === '(') {
        i++;
        const v = expr();
        if (s[i] !== ')') throw new Error('括号未闭合');
        i++;
        return v;
      }
      return num();
    };
    const term = (): number => {
      let v = factor();
      while (s[i] === '*' || s[i] === '/') {
        const op = s[i++];
        const r = factor();
        if (op === '/') {
          if (r === 0) throw new Error('不能除以 0');
          v /= r;
        } else {
          v *= r;
        }
      }
      return v;
    };
    const expr = (): number => {
      let v = term();
      while (s[i] === '+' || s[i] === '-') {
        const op = s[i++];
        const r = term();
        v = op === '+' ? v + r : v - r;
      }
      return v;
    };
    const v = expr();
    if (i !== s.length || !Number.isFinite(v)) throw new Error('算式格式有误');
    const cents = Math.round(v * 100);
    if (!Number.isSafeInteger(cents) || cents <= 0) throw new Error('金额必须大于 0');
    return { ok: true, cents, hasOp: /[+\-*/]/.test(s) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : '算式格式有误' };
  }
}

export function parseYuanToCents(input: string): number | null {
  const result = evalAmountExpr(input);
  return result.ok ? result.cents : null;
}
