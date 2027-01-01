import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import DateField from './DateField';
import CategoryIcon from './CategoryIcon';
import { categoryIcon } from '../data/icons';
import {
  ENTRY_TAGS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  categoryColor,
  evalAmountExpr,
  formatMoney,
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

const OP_KEYS: Array<{ key: string; label: string; eq?: boolean }> = [
  { key: '+', label: '＋' },
  { key: '-', label: '−' },
  { key: '*', label: '×' },
  { key: '/', label: '÷' },
  { key: '(', label: '(' },
  { key: ')', label: ')' },
  { key: 'back', label: 'back' },
  { key: '=', label: '＝', eq: true },
];

export default function EntryForm({ customCategories, onSubmit, onCustomCategory, onSaved, defaultDate }: Props) {
  const uid = useId();
  const amountRef = useRef<HTMLInputElement>(null);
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

  const parsed = evalAmountExpr(amount);
  let calcHint: ReactNode = <span>支持 + − × ÷ 与括号，如 38+12.5、3*15</span>;
  if (amount.trim()) {
    calcHint = !parsed.ok ? (
      <span>{parsed.error}</span>
    ) : parsed.hasOp ? (
      <>
        <span className="res num">= {formatMoney(parsed.cents)}</span>
        <span>按「＝」或保存即计入</span>
      </>
    ) : (
      <span>支持 + − × ÷，例如 38+12.5</span>
    );
  }

  function pressOp(op: string) {
    setError('');
    setAmount((prev) => {
      if (op === 'back') return prev.slice(0, -1);
      if (op === '=') {
        const r = evalAmountExpr(prev);
        return r.ok ? (r.cents / 100).toFixed(2) : prev;
      }
      if (/[+\-*/]$/.test(prev) && /[+\-*/]/.test(op)) return `${prev.slice(0, -1)}${op}`;
      return `${prev}${op}`;
    });
    amountRef.current?.focus();
  }

  function switchType(next: EntryType) {
    setType(next);
    setCategory((next === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES)[0]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSubmit({
        amountCents: parsed.cents,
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

      <div className="amt-wrap">
        <input
          ref={amountRef}
          className="amt-big num"
          inputMode="decimal"
          aria-label="金额或算式，支持加减乘除与括号"
          placeholder="¥ 0.00"
          value={amount}
          onChange={(e) => { setAmount(e.target.value); setError(''); }}
          autoComplete="off"
        />
        <div className={`calc-bar${amount.trim() && !parsed.ok ? ' error' : ''}`} aria-live="polite">
          {calcHint}
        </div>
        <div className="op-row">
          {OP_KEYS.map((op) => (
            <button
              key={op.key}
              type="button"
              className={`op-key${op.eq ? ' eq' : ''}`}
              aria-label={op.key === 'back' ? '退格' : op.label}
              onClick={() => pressOp(op.key)}
            >
              {op.key === 'back' ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9L3 12 9 5z" />
                  <path d="m12 9 5 6M17 9l-5 6" />
                </svg>
              ) : (
                op.label
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="cat-grid">
        {categories.map((item) => {
          const c = categoryColor(item, customCategories);
          const active = category === item;
          return (
            <button
              type="button"
              key={item}
              className={`cat-item${active ? ' active' : ''}`}
              onClick={() => setCategory(item)}
            >
              <span className="cico" style={{ background: active ? c : `${c}1f`, color: active ? '#fff' : c }}>
                <CategoryIcon name={categoryIcon(item, customCategories)} />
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
        {saving ? '保存中…' : '保存'}
      </button>
    </form>
  );
}
