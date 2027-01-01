import { useState } from 'react';
import CategoryIcon from './CategoryIcon';
import {
  DEFAULT_CATEGORY_ICON,
  ICON_CHOICES,
  iconLabel,
} from '../data/icons';
import { CATEGORY_PALETTE, categoryColor, type CustomCategory } from '../types';

interface Props {
  custom: CustomCategory[];
  onCreate: (name: string, color: string, icon: string) => Promise<void>;
  onRename: (oldName: string, newName: string) => Promise<void>;
  onDelete: (name: string) => Promise<void>;
  onIconChange: (name: string, icon: string) => Promise<void>;
  onClose: () => void;
}

export default function CategoryManager({
  custom,
  onCreate,
  onRename,
  onDelete,
  onIconChange,
  onClose,
}: Props) {
  const [mode, setMode] = useState<'manage' | 'create'>('manage');
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(CATEGORY_PALETTE[3]);
  const [icon, setIcon] = useState<string>(DEFAULT_CATEGORY_ICON);
  const [editingIconCat, setEditingIconCat] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleCreate() {
    const trimmed = name.trim().slice(0, 6);
    if (!trimmed) {
      setError('请输入分类名称');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onCreate(trimmed, color, icon);
      setName('');
      setIcon(DEFAULT_CATEGORY_ICON);
      setMode('manage');
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建失败');
    } finally {
      setBusy(false);
    }
  }

  async function handleRename(oldName: string, next: string) {
    const trimmed = next.trim().slice(0, 6);
    if (!trimmed || trimmed === oldName) return;
    try {
      await onRename(oldName, trimmed);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : '重命名失败');
    }
  }

  async function handleIconChange(catName: string, nextIcon: string) {
    try {
      await onIconChange(catName, nextIcon);
      setEditingIconCat(null);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : '更换图标失败');
    }
  }

  const iconPicker = (selected: string, onPick: (key: string) => void) => (
    <div className="icon-grid">
      {ICON_CHOICES.map((key) => (
        <button
          key={key}
          type="button"
          className={`icon-opt${selected === key ? ' active' : ''}`}
          title={iconLabel(key)}
          aria-label={`图标：${iconLabel(key)}`}
          onClick={() => onPick(key)}
        >
          <CategoryIcon name={key} />
        </button>
      ))}
    </div>
  );

  if (mode === 'create') {
    return (
      <>
        <div className="field">
          <label htmlFor="new-cat-name">分类名称（支出与收入通用，最多 6 字）</label>
          <input
            id="new-cat-name"
            value={name}
            maxLength={6}
            placeholder="例如 宠物、咖啡、订阅"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void handleCreate(); }}
          />
        </div>
        <div className="field">
          <label>图标</label>
          {iconPicker(icon, setIcon)}
        </div>
        <div className="field">
          <label>标识色</label>
          <div className="swatches">
            {CATEGORY_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                className={color === c ? 'active' : ''}
                style={{ background: c }}
                aria-label={`选择颜色 ${c}`}
                onClick={() => setColor(c)}
              />
            ))}
          </div>
        </div>
        {error && <p className="error-text">{error}</p>}
        <button type="button" className="btn primary" disabled={busy} style={{ width: '100%', padding: 12 }} onClick={() => void handleCreate()}>
          {busy ? '创建中…' : '创建分类'}
        </button>
        <button type="button" className="link" style={{ display: 'block', margin: '12px auto 0' }} onClick={() => setMode('manage')}>
          返回管理
        </button>
      </>
    );
  }

  return (
    <>
      {custom.length ? (
        custom.map((c) => (
          <CategoryRow
            key={c.name}
            category={c}
            editing={editingIconCat === c.name}
            onToggleIcon={() => setEditingIconCat((prev) => (prev === c.name ? null : c.name))}
            onRename={handleRename}
            onDelete={onDelete}
          />
        ))
      ) : (
        <p className="hint" style={{ padding: '18px 0', textAlign: 'center' }}>还没有自定义分类，点击下方新建</p>
      )}
      {editingIconCat && (
        <div className="icon-edit-panel">
          <div className="icon-edit-title">为「{editingIconCat}」选择图标</div>
          {iconPicker(
            custom.find((c) => c.name === editingIconCat)?.icon || DEFAULT_CATEGORY_ICON,
            (key) => void handleIconChange(editingIconCat, key),
          )}
        </div>
      )}
      <button
        type="button"
        className="btn primary"
        style={{ width: '100%', padding: 12, marginTop: 12 }}
        onClick={() => { setEditingIconCat(null); setMode('create'); }}
      >
        ＋ 新建分类
      </button>
      <p className="hint">点左侧图标可随时更换；自定义分类支出与收入通用，删除分类不会改动已记录的历史账单。点「完成」返回。</p>
      <button type="button" className="btn ghost" style={{ width: '100%', marginTop: 10 }} onClick={onClose}>
        完成
      </button>
    </>
  );
}

function CategoryRow({
  category,
  editing,
  onToggleIcon,
  onRename,
  onDelete,
}: {
  category: CustomCategory;
  editing: boolean;
  onToggleIcon: () => void;
  onRename: (oldName: string, next: string) => Promise<void>;
  onDelete: (name: string) => Promise<void>;
}) {
  const [value, setValue] = useState(category.name);
  const c = categoryColor(category.name, [category]);
  return (
    <div className="cat-manage-row">
      <button
        type="button"
        className={`cat-ico editable${editing ? ' active' : ''}`}
        style={{ width: 32, height: 32, background: `${c}1f`, color: c }}
        title="点击更换图标"
        aria-label={`更换「${category.name}」的图标`}
        onClick={onToggleIcon}
      >
        <CategoryIcon name={category.icon || DEFAULT_CATEGORY_ICON} />
      </button>
      <input
        value={value}
        maxLength={6}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => void onRename(category.name, value)}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      />
      <button type="button" className="mini danger" onClick={() => void onDelete(category.name)}>
        删除
      </button>
    </div>
  );
}
