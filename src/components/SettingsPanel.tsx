import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Settings, ThemeMode } from '../types';
import type { SyncState } from '../sync/engine';

interface Props {
  settings: Settings | null;
  syncState: SyncState;
  persistent: boolean;
  entryCount: number;
  conflictCount: number;
  customCategoryCount: number;
  budgetCount: number;
  theme: ThemeMode;
  onSave: (patch: Partial<Omit<Settings, 'key'>>) => Promise<void>;
  onTest: (patch: Partial<Omit<Settings, 'key'>>) => Promise<string>;
  onSync: () => void;
  onExport: () => void;
  onImport: (file: File) => Promise<void>;
  onClearLocal: () => Promise<void>;
  onThemeChange: (theme: ThemeMode) => void;
  onManageCategories: () => void;
  onManageBudgets: () => void;
  onResetFab: () => void;
}

export default function SettingsPanel(props: Props) {
  const [owner, setOwner] = useState('');
  const [repo, setRepo] = useState('');
  const [branch, setBranch] = useState('main');
  const [token, setToken] = useState('');
  const [autoSync, setAutoSync] = useState(true);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!props.settings) return;
    setOwner(props.settings.owner);
    setRepo(props.settings.repo);
    setBranch(props.settings.branch || 'main');
    setToken(props.settings.token);
    setAutoSync(props.settings.autoSync);
  }, [props.settings]);

  const patch = () => ({
    owner: owner.trim(),
    repo: repo.trim(),
    branch: branch.trim() || 'main',
    token: token.trim(),
    autoSync,
  });

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await props.onSave(patch());
      setMessage('已保存在本机');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '保存失败');
    } finally {
      setBusy(false);
    }
  }

  async function handleTest() {
    setBusy(true);
    setMessage('正在验证…');
    try {
      setMessage(`连接成功：${await props.onTest(patch())}`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '连接失败');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="card">
        <div className="card-h"><h2>外观与交互</h2><span className="tag">本地偏好</span></div>
        <div className="field">
          <label>配色主题</label>
          <div className="seg three" style={{ marginBottom: 0 }}>
            {([
              ['auto', '跟随系统'],
              ['light', '浅色'],
              ['dark', '深色'],
            ] as const).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                className={props.theme === mode ? 'active' : ''}
                onClick={() => props.onThemeChange(mode)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="settings-row">
          <div>
            <div>自定义分类</div>
            <div className="sub">{props.customCategoryCount} 个自定义分类，随私有仓库备份</div>
          </div>
          <button type="button" className="btn ghost" onClick={props.onManageCategories}>管理分类</button>
        </div>
        <div className="settings-row">
          <div>
            <div>月度预算</div>
            <div className="sub">{props.budgetCount} 项预算，支持总预算与分类预算</div>
          </div>
          <button type="button" className="btn ghost" onClick={props.onManageBudgets}>设置预算</button>
        </div>
        <div className="settings-row">
          <div>
            <div>悬浮加号位置</div>
            <div className="sub">手指按住可拖动换位置，双击可复位</div>
          </div>
          <button type="button" className="btn ghost" onClick={props.onResetFab}>恢复默认</button>
        </div>
        <div className="settings-row">
          <div>
            <div>订阅自动记账</div>
            <div className="sub">打开 App 时自动补记到期订阅；iOS 无后台任务</div>
          </div>
          <span className="tag sub">已开启</span>
        </div>
      </div>

      <form className="card" onSubmit={handleSave}>
        <div className="card-h"><h2>GitHub 私有备份仓库</h2><span className="tag">本地优先</span></div>
        <div className="row">
          <div className="field">
            <label htmlFor="owner">用户名 / 组织</label>
            <input id="owner" value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="your-name" autoCapitalize="none" autoCorrect="off" />
          </div>
          <div className="field">
            <label htmlFor="repo">私有仓库名</label>
            <input id="repo" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="AccountBook-Vault" autoCapitalize="none" autoCorrect="off" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="branch">分支</label>
          <input id="branch" value={branch} onChange={(e) => setBranch(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="token">Fine-grained PAT（仅授权该仓库 Contents 读写）</label>
          <input id="token" type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_..." autoCapitalize="none" autoCorrect="off" />
          <p className="hint">这里必须填私有仓库：账本只存在私有仓库里，公开工程仓仅有网页代码、不含任何账单数据。Token 只保存在本机 IndexedDB，且同步前会校验仓库确为私有。</p>
        </div>
        <label className="switch-row">
          <span>记账后自动增量备份</span>
          <input type="checkbox" checked={autoSync} onChange={(e) => setAutoSync(e.target.checked)} />
        </label>
        <div className="actions">
          <button type="submit" className="primary" disabled={busy}>保存设置</button>
          <button type="button" className="ghost" onClick={handleTest} disabled={busy}>测试连接</button>
        </div>
        {message && <p className="hint">{message}</p>}
      </form>

      <div className="card">
        <div className="card-h"><h2>同步与存储状态</h2></div>
        <div className="settings-row"><span>同步状态</span><span>{props.syncState.message || '—'}</span></div>
        <div className="settings-row"><span>上次同步</span><span>{props.syncState.lastSyncAt ? new Date(props.syncState.lastSyncAt).toLocaleString('zh-CN') : '尚未同步'}</span></div>
        <div className="settings-row"><span>本机账单</span><span>{props.entryCount} 条</span></div>
        <div className="settings-row"><span>冲突记录</span><span>{props.conflictCount} 条</span></div>
        <div className="settings-row"><span>持久化存储</span><span>{props.persistent ? '已获准' : '尽力而为'}</span></div>
        <div className="actions">
          <button type="button" className="ghost" onClick={props.onSync}>立即同步</button>
        </div>
      </div>

      <div className="card">
        <div className="card-h"><h2>数据备份与恢复</h2></div>
        <div className="actions">
          <button type="button" className="ghost" onClick={props.onExport}>导出 JSON</button>
          <button type="button" className="ghost" onClick={() => fileRef.current?.click()}>导入 JSON</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void props.onImport(file);
              e.target.value = '';
            }}
          />
        </div>
        <p className="hint">导出包含账本、自定义分类、订阅定义与预算；换手机时在新机填入同一仓库 Token 并点「立即同步」，即可从 GitHub 恢复全部数据。</p>
        <div className="actions">
          <button
            type="button"
            className="danger"
            onClick={() => {
              if (window.confirm('清空本机全部账单？远端备份不会被删除，下次同步会重新拉回。')) {
                void props.onClearLocal();
              }
            }}
          >
            清空本机数据
          </button>
        </div>
      </div>
    </>
  );
}
