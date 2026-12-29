import { formatMoney, monthKey, type Entry, type Period } from '../types';

interface Props {
  period: Period;
  entries: Entry[];
  onPick: (month: string) => void;
}

export default function YearMonthTable({ period, entries, onPick }: Props) {
  const todayMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  return (
    <div className="year-table">
      {Array.from({ length: 12 }, (_, idx) => {
        const key = `${period.year}-${String(idx + 1).padStart(2, '0')}`;
        const rows = entries.filter((e) => monthKey(e.date) === key);
        const expense = rows.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amountCents, 0);
        const income = rows.filter((e) => e.type === 'income').reduce((s, e) => s + e.amountCents, 0);
        return (
          <button
            type="button"
            key={key}
            className={`year-row${key === todayMonth ? ' now' : ''}`}
            onClick={() => onPick(key)}
          >
            <span className="m">{idx + 1}月{key === todayMonth ? ' · 今' : ''}</span>
            <span className="num out">支 {formatMoney(expense)}</span>
            <span className="num in">收 {formatMoney(income)}</span>
            <span className="num bal">{rows.length ? formatMoney(income - expense) : '—'}</span>
          </button>
        );
      })}
    </div>
  );
}
