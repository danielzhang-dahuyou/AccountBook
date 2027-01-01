import Dexie, { type Table } from 'dexie';
import type {
  BudgetItem,
  ConflictRecord,
  CustomCategory,
  Entry,
  LedgerConfig,
  Settings,
  Subscription,
  SyncMeta,
  UiPrefs,
} from './types';

class LedgerDB extends Dexie {
  entries!: Table<Entry, string>;
  settings!: Table<Settings, string>;
  meta!: Table<SyncMeta, string>;
  conflicts!: Table<ConflictRecord, string>;
  categories!: Table<CustomCategory, string>;
  subscriptions!: Table<Subscription, string>;
  budgets!: Table<BudgetItem, string>;
  ui!: Table<UiPrefs, string>;

  constructor() {
    super('account-book');
    this.version(1).stores({
      entries: 'id, date, type, category, updatedAt, deleted',
      settings: 'key',
      meta: 'key',
      conflicts: 'key, entryId, detectedAt',
    });
    this.version(2).stores({
      categories: 'name, updatedAt, deleted',
      subscriptions: 'id, nextDue, active, updatedAt, deleted',
      ui: 'key',
    });
    this.version(3)
      .stores({
        budgets: 'category, updatedAt, deleted',
      })
      .upgrade(async (tx) => {
        // 旧版统计页有 4 个写死的分类预算，升级时把它们转为可编辑预算，避免用户看到数值突变
        const count = await tx.table('budgets').count();
        if (count > 0) return;
        const now = Date.now();
        await tx.table('budgets').bulkPut(
          ([['餐饮', 180000], ['购物', 120000], ['交通', 40000], ['娱乐', 60000]] as const).map(
            ([category, limitCents]) => ({ category, limitCents, updatedAt: now, deleted: 0 as const }),
          ),
        );
      });
    this.version(4).upgrade(async (tx) => {
      // 旧自定义分类没有 icon 字段，补默认星标保证向后兼容
      await tx.table('categories').toCollection().modify((c: CustomCategory) => {
        if (!c.icon) c.icon = 'star';
      });
    });
  }
}

export const db = new LedgerDB();

export async function getSettings(): Promise<Settings | undefined> {
  return db.settings.get('main');
}

export async function saveSettings(patch: Partial<Omit<Settings, 'key'>>): Promise<Settings> {
  const prev = await getSettings();
  const next: Settings = {
    key: 'main',
    owner: prev?.owner ?? '',
    repo: prev?.repo ?? '',
    branch: prev?.branch ?? 'main',
    token: prev?.token ?? '',
    deviceId: prev?.deviceId ?? crypto.randomUUID(),
    autoSync: prev?.autoSync ?? true,
    ...patch,
  };
  await db.settings.put(next);
  return next;
}

export async function getMeta(): Promise<SyncMeta> {
  return (await db.meta.get('main')) ?? {
    key: 'main',
    lastSyncAt: 0,
    blobSha: {},
    lastError: '',
  };
}

export async function saveMeta(patch: Partial<Omit<SyncMeta, 'key'>>): Promise<void> {
  const prev = await getMeta();
  await db.meta.put({ ...prev, ...patch, key: 'main' });
}

export async function getUiPrefs(): Promise<UiPrefs> {
  return (await db.ui.get('ui')) ?? { key: 'ui', fabPos: null, theme: 'auto' };
}

export async function saveUiPrefs(patch: Partial<Omit<UiPrefs, 'key'>>): Promise<UiPrefs> {
  const prev = await getUiPrefs();
  const next = { ...prev, ...patch, key: 'ui' as const };
  await db.ui.put(next);
  return next;
}

export async function getLedgerConfig(): Promise<LedgerConfig> {
  const [categories, subscriptions, budgets] = await Promise.all([
    db.categories.toArray(),
    db.subscriptions.toArray(),
    db.budgets.toArray(),
  ]);
  return { categories, subscriptions, budgets };
}

export async function applyRemoteConfig(config: LedgerConfig): Promise<void> {
  await Promise.all([
    db.categories.clear(),
    db.subscriptions.clear(),
    db.budgets.clear(),
  ]);
  if (config.categories.length) await db.categories.bulkPut(config.categories);
  if (config.subscriptions.length) await db.subscriptions.bulkPut(config.subscriptions);
  if (config.budgets.length) await db.budgets.bulkPut(config.budgets);
}

export async function activeEntries(): Promise<Entry[]> {
  const all = await db.entries.toArray();
  return all.filter((e) => e.deleted === 0).sort(sortEntries);
}

export function sortEntries(a: Entry, b: Entry): number {
  return b.date.localeCompare(a.date) || b.createdAt - a.createdAt || b.id.localeCompare(a.id);
}
