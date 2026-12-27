import { useCallback, useEffect, useState } from 'react';
import { activeEntries, db, getSettings, saveSettings } from './db';
import { formatMoney, newId, todayISO, type Entry, type Settings } from './types';
import { mergeEntries } from './sync/merge';
import { parseJSONL } from './data/jsonl';
import { testConnection } from './sync/github';
import {
  isStoragePersistent,
  runSync,
  scheduleSync,
  subscribeSync,
  type SyncState,
} from './sync/engine';
import EntryForm, { type EntryDraft } from './components/EntryForm';
import EntryList from './components/EntryList';
import Summary from './components/Summary';
import SettingsPanel from './components/SettingsPanel';

type Tab = 'entries' | 'stats' | 'settings';

export default function App() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [syncState, setSyncState] = useState<SyncState>({
    status: 'idle',
    message: '',
    lastSyncAt: 0,
    pending: false,
  });
  const [tab, setTab] = useState<Tab>('entries');
  const [persistent, setPersistent] = useState(false);
  const [conflictCount, setConflictCount] = useState(0);

  const refresh = useCallback(async () => {
    const [list, cfg, conflicts, isPersistent] = await Promise.all([
      activeEntries(),
      getSettings(),
      db.conflicts.count(),
      isStoragePersistent(),
    ]);
    setEntries(list);
    setSettings(cfg ?? null);
    setConflictCount(conflicts);
    setPersistent(isPersistent);
  }, []);

  useEffect(() => {
    void refresh();
    return subscribeSync((next) => {
      setSyncState(next);
      if (next.status === 'success' || next.status === 'error') void refresh();
    });
  }, [refresh]);

  async function addEntry(draft: EntryDraft) {
    const cfg = await getSettings();
    const now = Date.now();
    const entry: Entry = {
      id: newId(),
      ...draft,
      createdAt: now,
      updatedAt: now,
      deleted: 0,
      deviceId: cfg?.deviceId ?? 'device',
    };
    await db.entries.put(entry);
    await refresh();
    scheduleSync();
  }

  async function deleteEntry(id: string) {
    const existing = await db.entries.get(id);
    if (!existing) return;
    await db.entries.put({ ...existing, deleted: 1, updatedAt: Date.now() });
    await refresh();
    scheduleSync();
  }

  async function handleSaveSettings(patch: Partial<Omit<Settings, 'key'>>) {
    const next = await saveSettings(patch);
    setSettings(next);
    scheduleSync(300);
  }

  async function handleTestConnection(patch: Partial<Omit<Settings, 'key'>>) {
    const next = await saveSettings(patch);
    setSettings(next);
    return testConnection(next);
  }

  async function handleExport() {
    const text = JSON.stringify(entries, null, 2);
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `account-book-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImport(file: File) {
    const text = await file.text();
    let imported: Entry[];
    try {
      const parsed: unknown = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error('格式不正确');
      imported = parseJSONL(parsed.map((x) => JSON.stringify(x)).join('\n'));
      if (!imported.length) throw new Error('空文件或格式不正确');
    } catch {
      const rows = parseJSONL(text);
      if (!rows.length) throw new Error('无法识别的 JSON 文件');
      imported = rows;
    }
    const local = await db.entries.toArray();
    const result = mergeEntries(local, imported);
    await db.entries.bulkPut(result.merged);
    await refresh();
    scheduleSync(300);
    window.alert(`已导入，合并后共 ${result.merged.filter((e) => e.deleted === 0).length} 条账单`);
  }

  async function handleClearLocal() {
    await db.entries.clear();
    await refresh();
    scheduleSync(300);
  }

  const month = todayISO().slice(0, 7);
  const monthEntries = entries.filter((e) => e.date.startsWith(month));
  const expense = monthEntries.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amountCents, 0);
  const income = monthEntries.filter((e) => e.type === 'income').reduce((s, e) => s + e.amountCents, 0);

  return (
    <div className="app">
      <header className="header">
        <h1>记账本</h1>
        <button
          type="button"
          className={`sync-pill ${syncState.status}`}
          onClick={() => void runSync()}
          title="点击立即同步"
        >
          <span className="dot" />
          {syncState.pending
            ? '待同步'
            : syncState.status === 'syncing'
              ? '同步中'
              : syncState.status === 'error'
                ? '同步失败'
                : syncState.message || (settings?.token ? '已就绪' : '未配置同步')}
        </button>
      </header>

      <div className="card overview">
        <div><div className="label">本月支出</div><div className="value expense">{formatMoney(expense)}</div></div>
        <div><div className="label">本月收入</div><div className="value income">{formatMoney(income)}</div></div>
        <div><div className="label">本月结余</div><div className="value">{formatMoney(income - expense)}</div></div>
      </div>

      {tab === 'entries' && (
        <>
          <EntryForm onSubmit={addEntry} />
          <div className="section-title">账单明细</div>
          <EntryList entries={entries} onDelete={(id) => void deleteEntry(id)} />
        </>
      )}

      {tab === 'stats' && <Summary entries={entries} />}

      {tab === 'settings' && (
        <SettingsPanel
          settings={settings}
          syncState={syncState}
          persistent={persistent}
          entryCount={entries.length}
          conflictCount={conflictCount}
          onSave={handleSaveSettings}
          onTest={handleTestConnection}
          onSync={() => void runSync()}
          onExport={() => void handleExport()}
          onImport={handleImport}
          onClearLocal={handleClearLocal}
        />
      )}

      <nav className="tabbar">
        <div className="tabbar-inner">
          <button type="button" className={tab === 'entries' ? 'active' : ''} onClick={() => setTab('entries')}>明细</button>
          <button type="button" className={tab === 'stats' ? 'active' : ''} onClick={() => setTab('stats')}>统计</button>
          <button type="button" className={tab === 'settings' ? 'active' : ''} onClick={() => setTab('settings')}>设置</button>
        </div>
      </nav>
    </div>
  );
}
