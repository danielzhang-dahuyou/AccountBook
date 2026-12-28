import { useState, type FormEvent } from 'react';
import { TOTAL_BUDGET, parseYuanToCents, type BudgetItem } from '../types';

interface Props {
  budgets: BudgetItem[];
  categories: string[];
  onSave: (limits: Record<string, number>) => Promise<void>;
  onClose: () => void;
}

function centsToYuan(cents: number): string {
  return (cents / 100).toFixed(2).replace(/\.00$/, '');
}

export default function BudgetPanel({ budgets, categories, onSave, onClose }: Props) {
  const current = Object.fromEntries(
    budgets.filter((b) => b.deleted === 0 && b.limitCents > 0).map((b) => [b.category, b.limitCents]),
  ) as Record<string, number>;

  const [total, setTotal] = useState(current[TOTAL_BUDGET] ? centsToYuan(current[TOTAL_BUDGET]) : '');
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      categories.map((c) => [c, current[c] ? centsToYuan(current[c]) : '']),
    ),
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const limits: Record<string, number> = {};
    const rawTotal = total.trim();
    if (rawTotal) {
      const cents = parseYuanToCents(rawTotal);
      if (cents === null) {
        setError('月度总预算需为大于 0 的金额，最多两位小数');
        return;
      }
      limits[TOTAL_BUDGET] = cents;
    }
    for (const cat of categories) {
      const raw = (values[cat] ?? '').trim();
      if (!raw) continue;
      const cents = parseYuanToCents(raw);
      if (cents === null) {
        setError(`「${cat}」预算需为大于 0 的金额，最多两位小数`);
        return;
      }
      limits[cat] = cents;
    }
    setError('');
    setBusy(true);
    try {
      await onSave(limits);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <p className="hint" style={{ marginTop: 0 }}>
        留空表示不设预算；预算只做进度提醒，不限制记账。保存后随账本一起备份到私有 Vault。
      </p>
      <div className="field budget-total">
        <label htmlFor="budget-total">月度总预算（元）</label>
        <input
          id="budget-total"
          inputMode="decimal"
          value={total}
          onChange={(e) => setTotal(e.target.value)}
          placeholder="例如 6000"
        />
      </div>
      <div className="budget-list">
        {categories.map((cat) => (
          <div className="budget-edit-row" key={cat}>
            <span>{cat}</span>
            <input
              inputMode="decimal"
              aria-label={`${cat}预算`}
              value={values[cat] ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, [cat]: e.target.value }))}
              placeholder="不设"
            />
          </div>
        ))}
      </div>
      {error && <p className="error-text">{error}</p>}
      <button type="submit" className="btn primary" disabled={busy} style={{ width: '100%', padding: 13 }}>
        {busy ? '保存中…' : '保存预算'}
      </button>
    </form>
  );
}
