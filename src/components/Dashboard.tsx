import {
  categoryColor,
  cycleMonths,
  daysBetween,
  formatMoney,
  monthKey,
  subEnded,
  todayISO,
  type BudgetItem,
  type CustomCategory,
  type Entry,
  type Subscription,
} from '../types';
import { BudgetBars, DonutChart } from './StatsBlocks';

interface Props {
  entries: Entry[];
  subs: Subscription[];
  customCategories: CustomCategory[];
  budgets: BudgetItem[];
  month: string;
  onNav: (view: string) => void;
  onEditBudgets: () => void;
}

export default function Dashboard({ entries, subs, customCategories, budgets, month, onNav, onEditBudgets }: Props) {
  const today = todayISO();
  const cur = entries.filter((e) => monthKey(e.date) === month);
  const expense = cur.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amountCents, 0);
  const income = cur.filter((e) => e.type === 'income').reduce((s, e) => s + e.amountCents, 0);
  const balance = income - expense;

  const activeSubs = subs.filter((s) => s.active && !subEnded(s));
  const monthly = activeSubs.reduce((acc, s) => acc + Math.round(s.amountCents / cycleMonths(s.cycle)), 0);
  const due = activeSubs.filter((s) => s.nextDue <= today).length;
  const soon = activeSubs.filter((s) => s.nextDue > today && daysBetween(today, s.nextDue) <= 7).length;
  const dueText = due ? `${due} 项已到期未计入` : soon ? `未来 7 天 ${soon} 项待扣费` : '暂无待扣费';

  const recent = [...cur].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 5);
  const groups = new Map<string, Entry[]>();
  for (const e of recent) {
    const list = groups.get(e.date);
    if (list) list.push(e);
    else groups.set(e.date, [e]);
  }

  return (
    <>
      <div className="card hero">
        <div className="kicker">本月结余</div>
        <div className="big num">{balance < 0 ? '-' : ''}{formatMoney(balance)}</div>
        <div className="split">
          <div><div className="lbl">本月支出</div><div className="val num out">{formatMoney(expense)}</div></div>
          <div><div className="lbl">本月收入</div><div className="val num in">{formatMoney(income)}</div></div>
        </div>
      </div>

      <div className="card" style={{ borderColor: 'var(--violet)' }}>
        <div className="card-h">
          <h2>固定订阅</h2>
          <button type="button" className="link" onClick={() => onNav('subs')}>管理订阅</button>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <span className="num" style={{ fontSize: 22, fontWeight: 650, color: 'var(--violet)' }}>{formatMoney(monthly)}</span>
            <span style={{ fontSize: 11, color: 'var(--ink-2)' }}> / 月 · 年化 <span className="num">{formatMoney(monthly * 12)}</span></span>
          </div>
          <span className={`tag${due ? ' warn' : ' sub'}`}>{dueText}</span>
        </div>
      </div>

      <div className="grid two">
        <div>
          <div className="card">
            <div className="card-h">
              <h2>预算进度</h2>
              <button type="button" className="link" onClick={onEditBudgets}>设置预算</button>
            </div>
            <BudgetBars entries={entries} month={month} budgets={budgets} />
          </div>
          <div className="card">
            <div className="card-h">
              <h2>最近账单</h2>
              <button type="button" className="link" onClick={() => onNav('entries')}>全部明细</button>
            </div>
            {recent.length ? (
              [...groups.entries()].map(([date, items]) => (
                <div key={date}>
                  <div className="day-title"><span>{Number(date.slice(5, 7))}月{Number(date.slice(8))}日</span></div>
                  {items.map((e) => {
                    const c = categoryColor(e.category, customCategories);
                    return (
                      <div className="entry" key={e.id}>
                        <div className="cat-ico" style={{ background: `${c}1f`, color: c }}>
                          {e.category.slice(0, 1)}
                        </div>
                        <div className="body">
                          <div className="title">{e.category}{e.note ? ` · ${e.note}` : ''}</div>
                          <div className="sub">
                            <span>{e.tag || (e.type === 'expense' ? '支出' : '收入')}</span>
                            {e.subscriptionId && <span className="tag sub">订阅</span>}
                          </div>
                        </div>
                        <div className={`amt num ${e.type === 'expense' ? 'expense' : 'income'}`}>
                          {e.type === 'expense' ? '-' : '+'}{formatMoney(e.amountCents)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))
            ) : (
              <div className="empty" style={{ padding: '12px 0' }}>本月还没有账单</div>
            )}
          </div>
        </div>
        <div>
          <div className="card">
            <div className="card-h">
              <h2>支出构成</h2>
              <button type="button" className="link" onClick={() => onNav('stats')}>详细统计</button>
            </div>
            <DonutChart entries={entries} month={month} customCategories={customCategories} />
          </div>
        </div>
      </div>
    </>
  );
}
