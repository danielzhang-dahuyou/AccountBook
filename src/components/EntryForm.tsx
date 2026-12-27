import { useState, type FormEvent } from 'react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  parseYuanToCents,
  todayISO,
  type EntryType,
} from '../types';

export interface EntryDraft {
  amountCents: number;
  type: EntryType;
  category: string;
  date: string;
  note: string;
}

export default function EntryForm({ onSubmit }: { onSubmit: (draft: EntryDraft) => Promise<void> }) {
  const [type, setType] = useState<EntryType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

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
        category: categories.includes(category as never) ? category : categories[0],
        date,
        note: note.trim(),
      });
      setAmount('');
      setNote('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <div className="segmented">
        <button type="button" className={type === 'expense' ? 'active' : ''} onClick={() => switchType('expense')}>
          支出
        </button>
        <button type="button" className={type === 'income' ? 'active' : ''} onClick={() => switchType('income')}>
          收入
        </button>
      </div>

      <div className="field">
        <label htmlFor="amount">金额（元）</label>
        <input
          id="amount"
          className="amount-input"
          inputMode="decimal"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          autoComplete="off"
        />
      </div>

      <div className="field">
        <label>分类</label>
        <div className="chips">
          {categories.map((item) => (
            <button
              type="button"
              key={item}
              className={`chip ${category === item ? 'active' : ''}`}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="row">
        <div className="field">
          <label htmlFor="date">日期</label>
          <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="note">备注</label>
          <input
            id="note"
            placeholder="选填"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={80}
          />
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}
      <button className="primary" type="submit" disabled={saving}>
        {saving ? '保存中…' : '记一笔'}
      </button>
    </form>
  );
}
