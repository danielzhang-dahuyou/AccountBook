import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Settings } from '../types';
import type { SyncState } from '../sync/engine';

interface Props {
  settings: Settings | null;
  syncState: SyncState;
  persistent: boolean;
  entryCount: number;
  conflictCount: number;
  onSave: (patch: Partial<Omit<Settings, 'key'>>) => Promise<void>;
  onTest: (patch: Partial<Omit<Settings, 'key'>>) => Promise<string>;
  onSync: () => void;
  onExport: () => void;
  onImport: (file: File) => Promise<void>;
  onClearLocal: () => Promise<void>;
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

  const patch = () => ({ owner: owner.trim(), repo: repo.trim(), branch: branch.trim() || 'main', token: token.trim(), autoSync });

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
      <form className="card" onSubmit={handleSave}>
        <div className="section-title" style={{ marginTop: 0 }}>GitHub 私有备份仓库</div>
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
          <button type="button" className="secondary" onClick={handleTest} disabled={busy}>测试连接</button>
        </div>
        {message && <p className="hint">{message}</p>}
      </form>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>同步与存储状态</div>
        <div className="cat-row"><span>同步状态</span><span>{props.syncState.message || '—'}</span></div>
        <div className="cat-row"><span>上次同步</span><span>{props.syncState.lastSyncAt ? new Date(props.syncState.lastSyncAt).toLocaleString('zh-CN') : '尚未同步'}</span></div>
        <div className="cat-row"><span>本机账单</span><span>{props.entryCount} 条</span></div>
        <div className="cat-row"><span>冲突记录</span><span>{props.conflictCount} 条</span></div>
        <div className="cat-row"><span>持久化存储</span><span>{props.persistent ? '已获准' : '尽力而为'}</span></div>
        <div className="actions">
          <button type="button" className="secondary" onClick={props.onSync}>立即同步</button>
        </div>
      </div>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>数据备份与恢复</div>
        <div className="actions">
          <button type="button" className="secondary" onClick={props.onExport}>导出 JSON</button>
          <button type="button" className="secondary" onClick={() => fileRef.current?.click()}>导入 JSON</button>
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
        <p className="hint">换手机时，在新机填入同一仓库的 Token 并点「立即同步」，即可从 GitHub 恢复全部账本。</p>
        <div className="actions">
          <button
            type="button"
            className="secondary danger"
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
