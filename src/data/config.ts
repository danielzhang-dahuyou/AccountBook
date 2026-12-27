import type { CustomCategory, LedgerConfig, Subscription, SubCycle } from '../types';

const CYCLES: SubCycle[] = ['month', 'quarter', 'year'];

export function serializeConfig(config: LedgerConfig): string {
  return (
    JSON.stringify(
      {
        categories: [...config.categories].sort((a, b) => a.name.localeCompare(b.name)),
        subscriptions: [...config.subscriptions].sort((a, b) => a.id.localeCompare(b.id)),
      },
      null,
      2,
    ) + '\n'
  );
}

export function parseConfig(text: string): LedgerConfig {
  const empty: LedgerConfig = { categories: [], subscriptions: [] };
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
          .map((c) => ({ ...c, deleted: c.deleted === 1 ? 1 : 0 }))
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
            active: s.active !== false,
            note: typeof s.note === 'string' ? s.note : '',
            createdAt: typeof s.createdAt === 'number' ? s.createdAt : s.updatedAt,
            deleted: s.deleted === 1 ? 1 : 0,
          }))
      : [];
    return { categories, subscriptions };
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
  const merged: LedgerConfig = {
    categories: [...catMap.values()].filter((c) => c.deleted === 0),
    subscriptions: [...subMap.values()].filter((s) => s.deleted === 0),
  };
  const changedLocally =
    JSON.stringify(merged.categories) !== JSON.stringify(local.categories) ||
    JSON.stringify(merged.subscriptions) !== JSON.stringify(local.subscriptions);
  return { merged, changedLocally };
}

export function isEmptyConfig(config: LedgerConfig): boolean {
  return config.categories.length === 0 && config.subscriptions.length === 0;
}
