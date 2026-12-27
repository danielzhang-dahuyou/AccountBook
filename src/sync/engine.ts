import { getMeta, getSettings } from '../db';
import { syncWithVault } from './github';

export type SyncStatus = 'idle' | 'syncing' | 'error' | 'success';

export interface SyncState {
  status: SyncStatus;
  message: string;
  lastSyncAt: number;
  pending: boolean;
}

type Listener = (state: SyncState) => void;

const listeners = new Set<Listener>();
let state: SyncState = { status: 'idle', message: '', lastSyncAt: 0, pending: false };
let running = false;
let rerunRequested = false;
let debounceTimer: number | undefined;
let listenersAttached = false;

function emit(): void {
  for (const listener of listeners) listener(state);
}

function setState(patch: Partial<SyncState>): void {
  state = { ...state, ...patch };
  emit();
}

export function subscribeSync(listener: Listener): () => void {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function isStoragePersistent(): Promise<boolean> {
  try {
    return (await navigator.storage?.persisted?.()) ?? false;
  } catch {
    return false;
  }
}

export async function runSync(): Promise<void> {
  if (running) {
    rerunRequested = true;
    return;
  }
  const settings = await getSettings();
  if (!settings?.token || !settings.owner || !settings.repo) {
    setState({ status: 'idle', message: '未配置 GitHub 同步', pending: false });
    return;
  }
  if (!settings.autoSync) {
    setState({ status: 'idle', message: '自动同步已暂停', pending: false });
    return;
  }

  running = true;
  setState({ status: 'syncing', message: '正在同步…', pending: false });

  try {
    const result = await syncWithVault(settings);
    const meta = await getMeta();
    const detail = result.pushedFiles.length
      ? `已备份 ${result.pushedFiles.length} 个月份文件`
      : '已是最新';
    setState({
      status: 'success',
      message: result.conflicts ? `${detail}，检测到 ${result.conflicts} 条冲突` : detail,
      lastSyncAt: meta.lastSyncAt,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '同步失败';
    setState({ status: 'error', message, lastSyncAt: state.lastSyncAt });
  } finally {
    running = false;
    if (rerunRequested) {
      rerunRequested = false;
      void runSync();
    }
  }
}

export function scheduleSync(delay = 1500): void {
  window.clearTimeout(debounceTimer);
  setState({ pending: true });
  debounceTimer = window.setTimeout(() => void runSync(), delay);
}

export function attachSyncListeners(): void {
  if (listenersAttached) return;
  listenersAttached = true;
  void getMeta().then((meta) => setState({ lastSyncAt: meta.lastSyncAt }));
  void requestPersistentStorage().then((granted) => {
    setState({
      message: granted ? '已申请持久化存储' : state.message,
    });
  });
  window.addEventListener('online', () => scheduleSync(300));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') scheduleSync(500);
  });
  scheduleSync(1200);
}
