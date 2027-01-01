import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import {
  activeEntries,
  db,
  getLedgerConfig,
  getSettings,
  getUiPrefs,
  saveSettings,
  saveUiPrefs,
} from './db';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  allCategories,
  newId,
  todayISO,
  type BudgetItem,
  type CustomCategory,
  type Entry,
  type Period,
  type Settings,
  type Subscription,
  type ThemeMode,
  type UiPrefs,
} from './types';
import { mergeEntries } from './sync/merge';
import { parseConfig } from './data/config';
import { parseJSONL } from './data/jsonl';
import { testConnection } from './sync/github';
import { bookSubscriptionNow, processDueSubscriptions } from './sync/subscriptions';
import {
  isStoragePersistent,
  runSync,
  scheduleSync,
  subscribeSync,
  type SyncState,
} from './sync/engine';
import EntryForm, { type EntryDraft } from './components/EntryForm';
import EntryList from './components/EntryList';
import Dashboard from './components/Dashboard';
import Summary from './components/Summary';
import SettingsPanel from './components/SettingsPanel';
import SubscriptionPanel, { type SubDraft } from './components/SubscriptionPanel';
import CategoryManager from './components/CategoryManager';
import BudgetPanel from './components/BudgetPanel';
import DraggableFab from './components/DraggableFab';
import Sheet from './components/Sheet';
import PeriodHeader from './components/PeriodHeader';
import {
  IconChart,
  IconDashboard,
  IconList,
  IconMoon,
  IconRepeat,
  IconSettings,
  IconSun,
} from './components/Icons';

type View = 'dashboard' | 'entries' | 'subs' | 'stats' | 'settings';
type SheetName = 'entry' | 'categories' | 'budgets' | null;

const NAV: Array<{ key: View; label: string; icon: () => ReactElement }> = [
  { key: 'dashboard', label: '总览', icon: IconDashboard },
  { key: 'entries', label: '明细', icon: IconList },
  { key: 'subs', label: '订阅', icon: IconRepeat },
  { key: 'stats', label: '统计', icon: IconChart },
  { key: 'settings', label: '设置', icon: IconSettings },
];

const VIEW_TITLE: Record<View, string> = {
  dashboard: '总览',
  entries: '明细',
  subs: '订阅',
  stats: '统计与预算',
  settings: '设置',
};

export default function App() {
  const stageRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [customCats, setCustomCats] = useState<CustomCategory[]>([]);
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [uiPrefs, setUiPrefs] = useState<UiPrefs>({ key: 'ui', fabPos: null, theme: 'auto' });
  const [syncState, setSyncState] = useState<SyncState>({
    status: 'idle',
    message: '',
    lastSyncAt: 0,
    pending: false,
  });
  const [view, setView] = useState<View>('dashboard');
  const [period, setPeriod] = useState<Period>(() => {
    const today = todayISO();
    return {
      view: 'month',
      year: Number(today.slice(0, 4)),
      month: today.slice(0, 7),
    };
  });
  const periodLoaded = useRef(false);
  const [sheet, setSheet] = useState<SheetName>(null);
  const [persistent, setPersistent] = useState(false);
  const [conflictCount, setConflictCount] = useState(0);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(''), 2400);
  }, []);

  const refresh = useCallback(async () => {
    const [list, cfg, conflicts, isPersistent, prefs, ledgerConfig] = await Promise.all([
      activeEntries(),
      getSettings(),
      db.conflicts.count(),
      isStoragePersistent(),
      getUiPrefs(),
      getLedgerConfig(),
    ]);
    setEntries(list);
    setSettings(cfg ?? null);
    setConflictCount(conflicts);
    setPersistent(isPersistent);
    setUiPrefs(prefs);
    setSubs(ledgerConfig.subscriptions);
    setCustomCats(ledgerConfig.categories);
    setBudgets(ledgerConfig.budgets);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = uiPrefs.theme;
  }, [uiPrefs.theme]);

  useEffect(() => {
    if (periodLoaded.current) return;
    periodLoaded.current = true;
    if (!uiPrefs.periodView && !uiPrefs.periodYear && !uiPrefs.periodMonth) return;
    const today = todayISO();
    setPeriod({
      view: uiPrefs.periodView === 'year' ? 'year' : 'month',
      year: uiPrefs.periodYear || Number(today.slice(0, 4)),
      month: /^\d{4}-\d{2}$/.test(uiPrefs.periodMonth ?? '') ? uiPrefs.periodMonth! : today.slice(0, 7),
    });
  }, [uiPrefs]);

  useEffect(() => {
    const unsubscribe = subscribeSync((next) => {
      setSyncState(next);
      if (next.status === 'success' || next.status === 'error') void refresh();
    });
    void (async () => {
      await refresh();
      const count = await processDueSubscriptions();
      if (count > 0) {
        await refresh();
        scheduleSync(800);
        showToast(`已自动记入 ${count} 笔到期订阅`);
      }
    })();
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      void processDueSubscriptions().then((count) => {
        if (count > 0) {
          void refresh();
          scheduleSync(800);
          showToast(`已自动补记 ${count} 笔到期订阅`);
        }
      });
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh, showToast]);

  async function addEntry(draft: EntryDraft) {
    const cfg = await getSettings();
    const now = Date.now();
    await db.entries.put({
      id: newId(),
      ...draft,
      createdAt: now,
      updatedAt: now,
      deleted: 0,
      deviceId: cfg?.deviceId ?? 'device',
    });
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

  async function createCategory(name: string, color: string, icon: string) {
    const trimmed = name.trim().slice(0, 6);
    if (!trimmed) throw new Error('请输入分类名称');
    const base: string[] = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];
    if (base.includes(trimmed) || customCats.some((c) => c.name === trimmed && c.deleted === 0)) {
      throw new Error('已有同名分类');
    }
    await db.categories.put({ name: trimmed, color, icon, updatedAt: Date.now(), deleted: 0 });
    await refresh();
    scheduleSync(600);
    showToast(`已创建分类「${trimmed}」`);
  }

  async function renameCategory(oldName: string, newName: string) {
    const trimmed = newName.trim().slice(0, 6);
    if (!trimmed || trimmed === oldName) return;
    const base: string[] = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];
    if (base.includes(trimmed) || customCats.some((c) => c.name === trimmed && c.deleted === 0)) {
      throw new Error('已有同名分类');
    }
    const prev = customCats.find((c) => c.name === oldName);
    if (!prev) return;
    const now = Date.now();
    await db.categories.bulkPut([
      { ...prev, deleted: 1, updatedAt: now },
      { ...prev, name: trimmed, updatedAt: now, deleted: 0 },
    ]);
    await refresh();
    scheduleSync(600);
  }

  async function updateCategoryIcon(name: string, icon: string) {
    const prev = customCats.find((c) => c.name === name);
    if (!prev || prev.icon === icon) return;
    await db.categories.put({ ...prev, icon, updatedAt: Date.now() });
    await refresh();
    scheduleSync(600);
  }

  async function deleteCategory(name: string) {
    const prev = customCats.find((c) => c.name === name);
    if (!prev) return;
    await db.categories.put({ ...prev, deleted: 1, updatedAt: Date.now() });
    await refresh();
    scheduleSync(600);
  }

  async function createSubscription(draft: SubDraft) {
    const now = Date.now();
    await db.subscriptions.put({
      id: newId(),
      ...draft,
      endDate: draft.endDate || undefined,
      active: true,
      createdAt: now,
      updatedAt: now,
      deleted: 0,
    });
    await refresh();
    scheduleSync(600);
    showToast('订阅已创建，到期会自动记账');
  }

  async function updateSubscription(id: string, draft: SubDraft) {
    const prev = await db.subscriptions.get(id);
    if (!prev) return;
    await db.subscriptions.put({ ...prev, ...draft, endDate: draft.endDate || undefined, updatedAt: Date.now() });
    await refresh();
    scheduleSync(600);
    showToast('订阅已更新');
  }

  async function saveBudgets(limits: Record<string, number>) {
    const now = Date.now();
    const rows: BudgetItem[] = Object.entries(limits)
      .filter(([, limitCents]) => limitCents > 0)
      .map(([category, limitCents]) => ({ category, limitCents, updatedAt: now, deleted: 0 }));
    const removed: BudgetItem[] = budgets
      .filter((b) => b.deleted === 0 && !(b.limitCents > 0 && limits[b.category] > 0))
      .map((b) => ({ ...b, deleted: 1, updatedAt: now }));
    await db.budgets.bulkPut([...rows, ...removed]);
    await refresh();
    scheduleSync(600);
    showToast('预算已保存并同步');
  }

  async function toggleSubscription(id: string) {
    const prev = await db.subscriptions.get(id);
    if (!prev) return;
    await db.subscriptions.put({ ...prev, active: !prev.active, updatedAt: Date.now() });
    await refresh();
    scheduleSync(600);
  }

  async function deleteSubscription(id: string) {
    const prev = await db.subscriptions.get(id);
    if (!prev) return;
    await db.subscriptions.put({ ...prev, deleted: 1, updatedAt: Date.now() });
    await refresh();
    scheduleSync(600);
  }

  async function bookNow(id: string) {
    const sub = subs.find((s) => s.id === id);
    if (!sub) return;
    const ok = await bookSubscriptionNow(sub);
    await refresh();
    scheduleSync(600);
    showToast(ok ? '已记入本月账单（到期日不变，不会重复）' : '本月已计入过该订阅');
  }

  async function bookDue() {
    const count = await processDueSubscriptions();
    await refresh();
    scheduleSync(600);
    showToast(count ? `已补记 ${count} 笔到期订阅` : '没有待补记的到期订阅');
  }

  async function updateUi(patch: Partial<Omit<UiPrefs, 'key'>>) {
    const next = await saveUiPrefs(patch);
    setUiPrefs(next);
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
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      entries,
      config: { categories: customCats, subscriptions: subs, budgets: budgets.filter((b) => b.deleted === 0) },
    };
    const text = JSON.stringify(payload, null, 2);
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
    let categories: CustomCategory[] = [];
    let subscriptions: Subscription[] = [];
    let importedBudgets: BudgetItem[] = [];
    try {
      const parsed: unknown = JSON.parse(text);
      if (Array.isArray(parsed)) {
        imported = parseJSONL(parsed.map((x) => JSON.stringify(x)).join('\n'));
      } else if (parsed && typeof parsed === 'object') {
        const obj = parsed as { entries?: unknown; config?: unknown };
        if (!Array.isArray(obj.entries)) throw new Error('格式不正确');
        imported = parseJSONL(obj.entries.map((x) => JSON.stringify(x)).join('\n'));
        const cfg = parseConfig(JSON.stringify(obj.config ?? {}));
        categories = cfg.categories;
        subscriptions = cfg.subscriptions;
        importedBudgets = cfg.budgets;
      } else {
        throw new Error('格式不正确');
      }
      if (!imported.length) throw new Error('空文件或格式不正确');
    } catch {
      imported = parseJSONL(text);
      if (!imported.length) throw new Error('无法识别的 JSON 文件');
    }
    const local = await db.entries.toArray();
    const result = mergeEntries(local, imported);
    await db.entries.bulkPut(result.merged);
    if (categories.length) await db.categories.bulkPut(categories);
    if (subscriptions.length) await db.subscriptions.bulkPut(subscriptions);
    if (importedBudgets.length) {
      const now = Date.now();
      const cleared = budgets.map((b) => ({ ...b, deleted: 1 as const, updatedAt: now }));
      await db.budgets.bulkPut([...cleared, ...importedBudgets.map((b) => ({ ...b, updatedAt: now }))]);
    }
    await refresh();
    scheduleSync(300);
    window.alert(`已导入，合并后共 ${result.merged.filter((e) => e.deleted === 0).length} 条账单`);
  }

  async function handleClearLocal() {
    await db.entries.clear();
    await refresh();
    scheduleSync(300);
  }

  const today = todayISO();
  const defaultEntryDate = period.view === 'month' && period.month !== today.slice(0, 7)
    ? `${period.month}-01`
    : today;
  const categories = allCategories(customCats);
  const expenseCategories = allCategories(customCats, 'expense');
  const activeCustom = customCats.filter((c) => c.deleted === 0);
  const pillClass = `pill ${syncState.status === 'error' ? 'error' : syncState.pending ? 'pending' : ''}`;
  const syncLabel = syncState.pending
    ? '待同步'
    : syncState.status === 'syncing'
      ? '同步中…'
      : syncState.status === 'error'
        ? '同步失败'
        : syncState.message || (settings?.token ? '已同步' : '未配置同步');

  function navigate(next: View) {
    setSheet(null);
    setView(next);
    stageRef.current?.querySelector('.main')?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }

  function updatePeriod(next: Period) {
    setPeriod(next);
    void updateUi({ periodView: next.view, periodYear: next.year, periodMonth: next.month });
  }

  function pickMonth(month: string, goEntries = false) {
    updatePeriod({ view: 'month', year: Number(month.slice(0, 4)), month });
    if (goEntries) navigate('entries');
    stageRef.current?.querySelector('.main')?.scrollTo({ top: 0 });
  }

  return (
    <div className="stage" ref={stageRef}>
      <div className="app">
        <aside className="sidebar">
          <div className="brand">记账本<small>Local-first · 私有同步</small></div>
          {NAV.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              className={`nav-btn${view === key ? ' active' : ''}`}
              onClick={() => navigate(key)}
            >
              <Icon />{label === '统计' ? '统计与预算' : label}
            </button>
          ))}
          <div className="side-foot">
            <div style={{ color: 'var(--brand)', fontWeight: 600, marginBottom: 6 }}>
              {settings?.token ? '私有备份已连接' : '尚未配置备份'}
            </div>
            {settings?.repo || 'AccountBook-Vault'}<br />
            本机 IndexedDB 为主数据<br />
            {syncState.lastSyncAt
              ? `最后同步：${new Date(syncState.lastSyncAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`
              : '尚未同步'}
          </div>
        </aside>

        <main className="main">
          <header className="topbar">
            <div>
              <div className="kicker">{Number(today.slice(5, 7))} 月 · {Number(today.slice(8))} 日</div>
              <h1>{VIEW_TITLE[view]}</h1>
            </div>
            <div className="top-actions">
              <button type="button" className={pillClass} onClick={() => void runSync()} title="点击立即同步">
                <span className="dot" />{syncLabel}
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label="切换主题"
                onClick={() => void updateUi({ theme: uiPrefs.theme === 'dark' ? 'light' : 'dark' })}
              >
                {uiPrefs.theme === 'dark' ? <IconSun /> : <IconMoon />}
              </button>
            </div>
          </header>

          {(view === 'dashboard' || view === 'entries' || view === 'stats') && (
            <PeriodHeader period={period} entries={entries} onChange={updatePeriod} />
          )}

          <section className={`view${view === 'dashboard' ? ' on' : ''}`}>
            <Dashboard
              entries={entries}
              subs={subs}
              customCategories={activeCustom}
              budgets={budgets}
              period={period}
              onNav={(v) => navigate(v as View)}
              onEditBudgets={() => setSheet('budgets')}
              onPickMonth={(m) => pickMonth(m, true)}
            />
            <div className="card quick-panel">
              <div className="card-h">
                <h2>快速记一笔</h2>
                <span className="hint" style={{ margin: 0 }}>自动备份</span>
              </div>
              <EntryForm
                customCategories={activeCustom}
                onSubmit={addEntry}
                onCustomCategory={() => setSheet('categories')}
                onSaved={() => showToast('已保存并自动备份')}
                defaultDate={defaultEntryDate}
              />
            </div>
          </section>

          <section className={`view${view === 'entries' ? ' on' : ''}`}>
            <EntryList
              entries={entries}
              customCategories={activeCustom}
              period={period}
              onDelete={(id) => void deleteEntry(id)}
              onManageCategories={() => setSheet('categories')}
              onPickMonth={pickMonth}
            />
          </section>

          <section className={`view${view === 'subs' ? ' on' : ''}`}>
            <SubscriptionPanel
              subs={subs}
              entries={entries}
              customCategories={activeCustom}
              categories={categories}
              onCreate={createSubscription}
              onUpdate={updateSubscription}
              onDelete={deleteSubscription}
              onToggle={toggleSubscription}
              onBookNow={bookNow}
              onBookDue={bookDue}
            />
          </section>

          <section className={`view${view === 'stats' ? ' on' : ''}`}>
            <Summary
              entries={entries}
              customCategories={activeCustom}
              budgets={budgets}
              period={period}
              onEditBudgets={() => setSheet('budgets')}
            />
          </section>

          <section className={`view${view === 'settings' ? ' on' : ''}`}>
            <SettingsPanel
              settings={settings}
              syncState={syncState}
              persistent={persistent}
              entryCount={entries.length}
              conflictCount={conflictCount}
              customCategoryCount={activeCustom.length}
              budgetCount={budgets.filter((b) => b.deleted === 0).length}
              theme={uiPrefs.theme}
              onSave={handleSaveSettings}
              onTest={handleTestConnection}
              onSync={() => void runSync()}
              onExport={() => void handleExport()}
              onImport={handleImport}
              onClearLocal={handleClearLocal}
              onThemeChange={(theme: ThemeMode) => void updateUi({ theme })}
              onManageCategories={() => setSheet('categories')}
              onManageBudgets={() => setSheet('budgets')}
              onResetFab={() => {
                void updateUi({ fabPos: null });
                showToast('加号已恢复默认位置');
              }}
            />
          </section>
        </main>

        <nav className="tabbar">
          <div className="tabbar-inner">
            {NAV.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                className={view === key ? 'active' : ''}
                onClick={() => navigate(key)}
              >
                <Icon />{label}
              </button>
            ))}
          </div>
        </nav>

        <DraggableFab
          stageRef={stageRef}
          pos={uiPrefs.fabPos}
          onMove={(fabPos) => void updateUi({ fabPos })}
          onReset={() => {
            void updateUi({ fabPos: null });
            showToast('加号已恢复默认位置');
          }}
          onClick={() => setSheet('entry')}
        />
      </div>

      <Sheet
        open={sheet !== null}
        onClose={() => setSheet(null)}
        title={sheet === 'categories' ? '分类管理' : sheet === 'budgets' ? '预算设置' : '记一笔'}
        action={
          sheet === 'categories' || sheet === 'budgets' ? (
            <button type="button" className="link" onClick={() => setSheet(null)}>完成</button>
          ) : undefined
        }
      >
        {sheet === 'categories' ? (
          <CategoryManager
            custom={activeCustom}
            onCreate={createCategory}
            onRename={renameCategory}
            onDelete={deleteCategory}
            onIconChange={updateCategoryIcon}
            onClose={() => setSheet(null)}
          />
        ) : sheet === 'budgets' ? (
          <BudgetPanel
            budgets={budgets}
            categories={expenseCategories}
            onSave={saveBudgets}
            onClose={() => setSheet(null)}
          />
        ) : (
          <EntryForm
            customCategories={activeCustom}
            onSubmit={addEntry}
            onCustomCategory={() => setSheet('categories')}
            onSaved={() => { setSheet(null); showToast('已保存并自动备份'); }}
            defaultDate={defaultEntryDate}
          />
        )}
      </Sheet>

      <div className={`toast${toastMsg ? ' on' : ''}`}>{toastMsg}</div>
    </div>
  );
}
