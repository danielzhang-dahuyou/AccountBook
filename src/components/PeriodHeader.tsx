import { formatMoney, monthKey, type Entry, type Period, type PeriodView } from '../types';
import Rail, { type RailItem } from './Rail';

interface Props {
  period: Period;
  entries: Entry[];
  onChange: (next: Period) => void;
}

export default function PeriodHeader({ period, entries, onChange }: Props) {
  const today = new Date();
  const todayYear = today.getFullYear();
  const todayMonth = `${todayYear}-${String(today.getMonth() + 1).padStart(2, '0')}`;

  const rows = entries.filter((e) =>
    period.view === 'year' ? e.date.startsWith(`${period.year}-`) : monthKey(e.date) === period.month,
  );
  const expense = rows.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amountCents, 0);
  const income = rows.filter((e) => e.type === 'income').reduce((s, e) => s + e.amountCents, 0);

  const monthItems: RailItem[] = Array.from({ length: 12 }, (_, idx) => {
    const key = `${period.year}-${String(idx + 1).padStart(2, '0')}`;
    return {
      key,
      label: `${idx + 1}月`,
      active: key === period.month,
      dot: key === todayMonth,
    };
  });

  function shiftYear(step: number) {
    const y = Math.min(2100, Math.max(2000, period.year + step));
    onChange({ ...period, year: y, month: `${y}-${period.month.slice(5)}` });
  }

  function setView(view: PeriodView) {
    onChange({ ...period, view });
  }

  return (
    <div className="phead">
      <div className="phead-top">
        <div className="phead-year">
          <button type="button" className="arrow" onClick={() => shiftYear(-1)} aria-label="上一年">‹</button>
          <span className="yr num">{period.year}</span><span className="unit">年</span>
          <button type="button" className="arrow" onClick={() => shiftYear(1)} aria-label="下一年">›</button>
          {period.year !== todayYear && (
            <button
              type="button"
              className="today"
              onClick={() => onChange({ ...period, year: todayYear, month: todayMonth })}
            >
              今年
            </button>
          )}
        </div>
        <div className="phead-seg">
          <button type="button" className={period.view === 'month' ? 'active' : ''} onClick={() => setView('month')}>
            月账单
          </button>
          <button type="button" className={period.view === 'year' ? 'active' : ''} onClick={() => setView('year')}>
            年账单
          </button>
        </div>
      </div>

      {period.view === 'month' && (
        <Rail
          id="monthRail"
          variant="month"
          items={monthItems}
          ariaLabel="选择月份"
          onSelect={(key) => onChange({ ...period, view: 'month', month: key, year: Number(key.slice(0, 4)) })}
        />
      )}

      <div className="phead-sub">
        <span>{period.view === 'year' ? `${period.year}年总账` : `${period.year}年${Number(period.month.slice(5))}月`}</span>
        <span>支出 <b className="num">{formatMoney(expense)}</b></span>
        <span>收入 <b className="num">{formatMoney(income)}</b></span>
        <span>结余 <b className="num">{formatMoney(income - expense)}</b></span>
        <span>{rows.length} 笔</span>
      </div>
    </div>
  );
}
