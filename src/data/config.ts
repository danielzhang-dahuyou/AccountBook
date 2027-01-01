import { DEFAULT_CATEGORY_ICON } from './icons';
import type { BudgetItem, CustomCategory, LedgerConfig, Subscription, SubCycle } from '../types';

const CYCLES: SubCycle[] = ['month', 'quarter', 'year'];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function serializeConfig(config: LedgerConfig): string {
  return (
    JSON.stringify(
      {
        categories: [...config.categories].sort((a, b) => a.name.localeCompare(b.name)),
        subscriptions: [...config.subscriptions].sort((a, b) => a.id.localeCompare(b.id)),
        budgets: [...config.budgets].sort((a, b) => a.category.localeCompare(b.category)),
      },
      null,
      2,
    ) + '\n'
  );
}

export function parseConfig(text: string): LedgerConfig {
  const empty: LedgerConfig = { categories: [], subscriptions: [], budgets: [] };
  try {
    const raw = JSON.parse(text) as Partial<LedgerConfig>;
    const categories: CustomCategory[] = Array.isArray(raw.categories)
      ? raw.categories
          .filter(
            (c): c is CustomCategory =>
              !!c &&
              typeof c.name === 'string' &&
              typeof c.color === 'string' &&
              typeof c.updatedAt === 'number',
          )
          .map((c) => ({
            ...c,
            icon: c.icon || DEFAULT_CATEGORY_ICON,
            deleted: c.deleted === 1 ? 1 : 0,
          }))
      : [];
    const subscriptions: Subscription[] = Array.isArray(raw.subscriptions)
      ? raw.subscriptions
          .filter(
            (s): s is Subscription =>
              !!s &&
              typeof s.id === 'string' &&
              typeof s.name === 'string' &&
              typeof s.amountCents === 'number' &&
              Number.isInteger(s.amountCents) &&
              typeof s.nextDue === 'string' &&
              typeof s.updatedAt === 'number',
          )
          .map((s) => ({
            ...s,
            cycle: CYCLES.includes(s.cycle) ? s.cycle : 'month',
            category: typeof s.category === 'string' ? s.category : '其他',
            endDate: typeof s.endDate === 'string' && ISO_DATE.test(s.endDate) ? s.endDate : undefined,
            active: s.active !== false,
            note: typeof s.note === 'string' ? s.note : '',
            createdAt: typeof s.createdAt === 'number' ? s.createdAt : s.updatedAt,
            deleted: s.deleted === 1 ? 1 : 0,
          }))
      : [];
    const budgets: BudgetItem[] = Array.isArray(raw.budgets)
      ? raw.budgets
          .filter(
            (b): b is BudgetItem =>
              !!b &&
              typeof b.category === 'string' &&
              typeof b.limitCents === 'number' &&
              Number.isFinite(b.limitCents) &&
              b.limitCents > 0 &&
              typeof b.updatedAt === 'number',
          )
          .map((b) => ({ ...b, deleted: b.deleted === 1 ? 1 : 0 }))
      : [];
    return { categories, subscriptions, budgets };
  } catch {
    return empty;
  }
}

function pickNewer<T extends { updatedAt: number; deleted: 0 | 1 }>(a: T, b: T): T {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b;
  return a.deleted === 0 ? a : b;
}

export function mergeConfig(
  local: LedgerConfig,
  remote: LedgerConfig,
): { merged: LedgerConfig; changedLocally: boolean } {
  const catMap = new Map<string, CustomCategory>();
  for (const c of [...remote.categories, ...local.categories]) {
    const prev = catMap.get(c.name);
    catMap.set(c.name, prev ? pickNewer(prev, c) : c);
  }
  const subMap = new Map<string, Subscription>();
  for (const s of [...remote.subscriptions, ...local.subscriptions]) {
    const prev = subMap.get(s.id);
    subMap.set(s.id, prev ? pickNewer(prev, s) : s);
  }
  const budgetMap = new Map<string, BudgetItem>();
  for (const b of [...remote.budgets, ...local.budgets]) {
    const prev = budgetMap.get(b.category);
    budgetMap.set(b.category, prev ? pickNewer(prev, b) : b);
  }
  const merged: LedgerConfig = {
    categories: [...catMap.values()].filter((c) => c.deleted === 0),
    subscriptions: [...subMap.values()].filter((s) => s.deleted === 0),
    budgets: [...budgetMap.values()].filter((b) => b.deleted === 0),
  };
  const changedLocally =
    JSON.stringify(merged.categories) !== JSON.stringify(local.categories) ||
    JSON.stringify(merged.subscriptions) !== JSON.stringify(local.subscriptions) ||
    JSON.stringify(merged.budgets) !== JSON.stringify(local.budgets);
  return { merged, changedLocally };
}

export function isEmptyConfig(config: LedgerConfig): boolean {
  return (
    config.categories.length === 0 &&
    config.subscriptions.length === 0 &&
    config.budgets.length === 0
  );
}
