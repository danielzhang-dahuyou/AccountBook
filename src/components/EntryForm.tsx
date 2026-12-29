import { useEffect, useId, useState, type FormEvent } from 'react';
import DateField from './DateField';
import {
  ENTRY_TAGS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  categoryColor,
  parseYuanToCents,
  todayISO,
  type CustomCategory,
  type EntryType,
} from '../types';

export interface EntryDraft {
  amountCents: number;
  type: EntryType;
  category: string;
  date: string;
  note: string;
  tag: string;
}

interface Props {
  customCategories: CustomCategory[];
  onSubmit: (draft: EntryDraft) => Promise<void>;
  onCustomCategory: () => void;
  onSaved?: () => void;
  defaultDate?: string;
}

export default function EntryForm({ customCategories, onSubmit, onCustomCategory, onSaved, defaultDate }: Props) {
  const uid = useId();
  const [type, setType] = useState<EntryType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [date, setDate] = useState(defaultDate || todayISO());
  const [tag, setTag] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (defaultDate) setDate(defaultDate);
  }, [defaultDate]);

  const categories =
    type === 'expense'
      ? [...EXPENSE_CATEGORIES, ...customCategories.filter((c) => c.deleted === 0).map((c) => c.name)]
      : [...INCOME_CATEGORIES, ...customCategories.filter((c) => c.deleted === 0).map((c) => c.name)];

  function switchType(next: EntryType) {
    setType(next);
    setCategory((next === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES)[0]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cents = parseYuanToCents(amount);
    if (cents === null) {
      setError('请输入大于 0 的金额，最多两位小数');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSubmit({
        amountCents: cents,
        type,
        category: categories.includes(category) ? category : categories[0],
        date,
        note: note.trim(),
        tag,
      });
      setAmount('');
      setNote('');
      setTag('');
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="seg">
        <button type="button" className={type === 'expense' ? 'active' : ''} onClick={() => switchType('expense')}>
          支出
        </button>
        <button type="button" className={type === 'income' ? 'active' : ''} onClick={() => switchType('income')}>
          收入
        </button>
      </div>

      <input
        className="amt-big num"
        inputMode="decimal"
        aria-label="金额"
        placeholder="¥ 0.00"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        autoComplete="off"
      />

      <div className="cat-grid">
        {categories.map((item) => {
          const c = categoryColor(item, customCategories);
          return (
            <button
              type="button"
              key={item}
              className={`cat-item${category === item ? ' active' : ''}`}
              onClick={() => setCategory(item)}
            >
              <span className="cico" style={category === item ? undefined : { background: `${c}1f`, color: c }}>
                {item.slice(0, 1)}
              </span>
              <span>{item}</span>
            </button>
          );
        })}
        <button type="button" className="cat-item add" onClick={onCustomCategory}>
          <span className="cico">＋</span>
          <span>自定义</span>
        </button>
      </div>

      <div className="row row-date-tag" style={{ marginBottom: 14 }}>
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor={`${uid}-date`}>日期</label>
          <DateField id={`${uid}-date`} value={date} onChange={setDate} required />
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor={`${uid}-tag`}>标签</label>
          <select id={`${uid}-tag`} value={tag} onChange={(e) => setTag(e.target.value)}>
            {ENTRY_TAGS.map((t) => (
              <option key={t} value={t}>{t || '无'}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor={`${uid}-note`}>备注</label>
        <input
          id={`${uid}-note`}
          placeholder="选填，例如 午餐 / 地铁"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={80}
        />
      </div>

      {error && <p className="error-text">{error}</p>}
      <button className="btn primary" type="submit" disabled={saving} style={{ width: '100%', padding: 13 }}>
        {saving ? '保存中…' : '保存并自动备份'}
      </button>
    </form>
  );
}
