import { formatMoney, type Entry } from '../types';

export default function Summary({ entries }: { entries: Entry[] }) {
  const active = entries.filter((e) => e.deleted === 0);
  const months: string[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }

  const stats = months.map((month) => {
    const rows = active.filter((e) => e.date.startsWith(month));
    return {
      month,
      expense: rows.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amountCents, 0),
      income: rows.filter((e) => e.type === 'income').reduce((s, e) => s + e.amountCents, 0),
    };
  });
  const max = Math.max(1, ...stats.flatMap((s) => [s.expense, s.income]));

  const currentMonth = months[months.length - 1];
  const current = stats[stats.length - 1];
  const catMap = new Map<string, number>();
  for (const e of active.filter((x) => x.date.startsWith(currentMonth) && x.type === 'expense')) {
    catMap.set(e.category, (catMap.get(e.category) ?? 0) + e.amountCents);
  }
  const catRows = [...catMap.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <>
      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>{currentMonth} 结余</div>
        <div className="overview">
          <div><div className="label">支出</div><div className="value expense">{formatMoney(current.expense)}</div></div>
          <div><div className="label">收入</div><div className="value income">{formatMoney(current.income)}</div></div>
          <div><div className="label">结余</div><div className="value">{formatMoney(current.income - current.expense)}</div></div>
        </div>
      </div>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>近 6 个月</div>
        {stats.map((s) => (
          <div className="bar-row" key={s.month}>
            <div className="bar-head">
              <span>{s.month}</span>
              <span>支 {formatMoney(s.expense)} / 收 {formatMoney(s.income)}</span>
            </div>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${(s.expense / max) * 100}%`, background: 'var(--expense)' }} />
            </div>
            <div className="bar-track" style={{ marginTop: 3 }}>
              <div className="bar-fill" style={{ width: `${(s.income / max) * 100}%`, background: 'var(--income)' }} />
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>本月支出分类</div>
        {catRows.length ? (
          catRows.map(([cat, cents]) => (
            <div className="cat-row" key={cat}>
              <span>{cat}</span>
              <span className="expense">{formatMoney(cents)}</span>
            </div>
          ))
        ) : (
          <div className="empty" style={{ padding: '12px 0' }}>本月暂无支出</div>
        )}
      </div>
    </>
  );
}
