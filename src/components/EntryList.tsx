import { formatMoney, type Entry } from '../types';

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function dayLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  return `${m}月${d}日 ${weekday}`;
}

export default function EntryList({
  entries,
  onDelete,
}: {
  entries: Entry[];
  onDelete: (id: string) => void;
}) {
  if (!entries.length) {
    return <div className="card empty">还没有账单，记下第一笔吧</div>;
  }

  const groups = new Map<string, Entry[]>();
  for (const entry of entries) {
    const list = groups.get(entry.date);
    if (list) list.push(entry);
    else groups.set(entry.date, [entry]);
  }

  return (
    <>
      {[...groups.entries()].map(([date, items]) => {
        const expense = items
          .filter((e) => e.type === 'expense')
          .reduce((sum, e) => sum + e.amountCents, 0);
        const income = items
          .filter((e) => e.type === 'income')
          .reduce((sum, e) => sum + e.amountCents, 0);
        return (
          <div className="day-group" key={date}>
            <div className="day-header">
              <span>{dayLabel(date)}</span>
              <span>
                {expense > 0 ? `支 ${formatMoney(expense)}` : ''}
                {expense > 0 && income > 0 ? ' · ' : ''}
                {income > 0 ? `收 ${formatMoney(income)}` : ''}
              </span>
            </div>
            {items.map((entry) => (
              <div className="entry" key={entry.id}>
                <div className="entry-body">
                  <div className="entry-title">{entry.category}{entry.note ? ` · ${entry.note}` : ''}</div>
                  <div className="entry-sub">{entry.type === 'expense' ? '支出' : '收入'}</div>
                </div>
                <span className={`entry-amount ${entry.type === 'expense' ? 'expense' : 'income'}`}>
                  {entry.type === 'expense' ? '-' : '+'}{formatMoney(entry.amountCents)}
                </span>
                <button
                  type="button"
                  className="entry-delete"
                  onClick={() => {
                    if (window.confirm('删除这笔账单？')) onDelete(entry.id);
                  }}
                >
                  删除
                </button>
              </div>
            ))}
          </div>
        );
      })}
    </>
  );
}
