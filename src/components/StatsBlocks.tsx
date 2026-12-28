import {
  TOTAL_BUDGET,
  categoryColor,
  formatMoney,
  monthKey,
  type BudgetItem,
  type CustomCategory,
  type Entry,
} from '../types';

export function BudgetBars({
  entries,
  month,
  budgets,
}: {
  entries: Entry[];
  month: string;
  budgets: BudgetItem[];
}) {
  const exp = entries.filter((e) => e.type === 'expense' && monthKey(e.date) === month);
  const active = budgets.filter((b) => b.deleted === 0 && b.limitCents > 0);
  const totalBudget = active.find((b) => b.category === TOTAL_BUDGET);
  const catBudgets = active.filter((b) => b.category !== TOTAL_BUDGET);
  if (!totalBudget && !catBudgets.length) {
    return <div className="empty" style={{ padding: '12px 0' }}>尚未设置预算，点上方「设置预算」开始</div>;
  }
  function row(name: string, used: number, limit: number) {
    const pct = Math.min(100, Math.round((used / limit) * 100));
    const cls = pct >= 100 ? 'over' : pct >= 80 ? 'warn' : '';
    return (
      <div className="budget-row" key={name}>
        <div className="budget-top">
          <span className="name">{name}</span>
          <span className="amt num">{formatMoney(used)} / {formatMoney(limit)}</span>
        </div>
        <div className="track"><div className={`fill ${cls}`} style={{ width: `${pct}%` }} /></div>
      </div>
    );
  }
  return (
    <>
      {totalBudget &&
        row('本月总预算', exp.reduce((s, e) => s + e.amountCents, 0), totalBudget.limitCents)}
      {catBudgets.map((b) =>
        row(b.category, exp.filter((e) => e.category === b.category).reduce((s, e) => s + e.amountCents, 0), b.limitCents),
      )}
    </>
  );
}

export function DonutChart({
  entries,
  month,
  customCategories,
}: {
  entries: Entry[];
  month: string;
  customCategories: CustomCategory[];
}) {
  const exp = entries.filter((e) => e.type === 'expense' && monthKey(e.date) === month);
  const total = exp.reduce((s, e) => s + e.amountCents, 0);
  const map = new Map<string, number>();
  for (const e of exp) map.set(e.category, (map.get(e.category) ?? 0) + e.amountCents);
  const arr = [...map.entries()].sort((a, b) => b[1] - a[1]);
  let offset = 0;
  const segs = arr.map(([cat, v]) => {
    const len = total ? (v / total) * 100 : 0;
    const c = categoryColor(cat, customCategories);
    const dashOffset = -offset;
    offset += len;
    return (
      <circle
        key={cat}
        cx="66"
        cy="66"
        r="48"
        fill="none"
        stroke={c}
        strokeWidth="18"
        strokeDasharray={`${len} ${100 - len}`}
        strokeDashoffset={dashOffset}
        transform="rotate(-90 66 66)"
      />
    );
  });
  const legend = arr.slice(0, 5).map(([cat, v]) => (
    <div className="legend-row" key={cat}>
      <span className="k"><span className="sw" style={{ background: categoryColor(cat, customCategories) }} />{cat}</span>
      <span className="num">{formatMoney(v)}</span>
    </div>
  ));

  return (
    <div className="donut-wrap">
      <svg className="donut" viewBox="0 0 132 132">
        <circle cx="66" cy="66" r="48" fill="none" stroke="var(--surface-2)" stroke-width="18" />
        {segs}
        <text x="66" y="62" textAnchor="middle" fontSize="11" fill="var(--ink-2)">本月支出</text>
        <text x="66" y="79" textAnchor="middle" fontSize="14" fontWeight="600" fill="var(--ink)">{formatMoney(total)}</text>
      </svg>
      <div className="legend">{legend.length ? legend : <span className="hint">本月暂无支出</span>}</div>
    </div>
  );
}

export function SixMonthBars({ entries }: { entries: Entry[] }) {
  const now = new Date();
  const months: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  const stats = months.map((month) => {
    const rows = entries.filter((e) => monthKey(e.date) === month);
    return {
      month,
      expense: rows.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amountCents, 0),
      income: rows.filter((e) => e.type === 'income').reduce((s, e) => s + e.amountCents, 0),
    };
  });
  const max = Math.max(1, ...stats.flatMap((s) => [s.expense, s.income]));
  return (
    <div className="bars">
      {stats.map((s) => (
        <div className="bar-col" key={s.month}>
          <div className="bar-pair">
            <div className="bar o" style={{ height: `${(s.expense / max) * 100}%` }} title={`支出 ${formatMoney(s.expense)}`} />
            <div className="bar i" style={{ height: `${(s.income / max) * 100}%` }} title={`收入 ${formatMoney(s.income)}`} />
          </div>
          <div className="m">{s.month.slice(5)}月</div>
        </div>
      ))}
    </div>
  );
}

export function CategoryRank({
  entries,
  month,
  customCategories,
}: {
  entries: Entry[];
  month: string;
  customCategories: CustomCategory[];
}) {
  const exp = entries.filter((e) => e.type === 'expense' && monthKey(e.date) === month);
  const map = new Map<string, number>();
  for (const e of exp) map.set(e.category, (map.get(e.category) ?? 0) + e.amountCents);
  const arr = [...map.entries()].sort((a, b) => b[1] - a[1]);
  const maxCat = arr.length ? arr[0][1] : 1;
  return (
    <>
      {arr.map(([c, v]) => (
        <div className="rank-row" key={c}>
          <span className="nm">{c}</span>
          <span className="tr">
            <span className="track">
              <span className="fill" style={{ display: 'block', width: `${(v / maxCat) * 100}%`, background: categoryColor(c, customCategories) }} />
            </span>
          </span>
          <span className="vl num">{formatMoney(v)}</span>
        </div>
      ))}
      {!arr.length && <div className="empty" style={{ padding: '12px 0' }}>本月暂无支出</div>}
    </>
  );
}
