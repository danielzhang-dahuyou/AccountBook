import Dexie, { type Table } from 'dexie';
import type { ConflictRecord, Entry, Settings, SyncMeta } from './types';

class LedgerDB extends Dexie {
  entries!: Table<Entry, string>;
  settings!: Table<Settings, string>;
  meta!: Table<SyncMeta, string>;
  conflicts!: Table<ConflictRecord, string>;

  constructor() {
    super('account-book');
    this.version(1).stores({
      entries: 'id, date, type, category, updatedAt, deleted',
      settings: 'key',
      meta: 'key',
      conflicts: 'key, entryId, detectedAt',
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

export async function activeEntries(): Promise<Entry[]> {
  const all = await db.entries.toArray();
  return all.filter((e) => e.deleted === 0).sort(sortEntries);
}

export function sortEntries(a: Entry, b: Entry): number {
  return b.date.localeCompare(a.date) || b.createdAt - a.createdAt || b.id.localeCompare(a.id);
}
