import {
  entryInPeriod,
  formatMoney,
  periodShort,
  type BudgetItem,
  type CustomCategory,
  type Entry,
  type Period,
} from '../types';
import { BudgetBars, CategoryRank, TrendBars } from './StatsBlocks';

interface Props {
  entries: Entry[];
  customCategories: CustomCategory[];
  budgets: BudgetItem[];
  period: Period;
  onEditBudgets: () => void;
}

export default function Summary({ entries, customCategories, budgets, period, onEditBudgets }: Props) {
  const cur = entries.filter((e) => entryInPeriod(e.date, period));
  const exp = cur.filter((e) => e.type === 'expense');
  const total = exp.reduce((s, e) => s + e.amountCents, 0);
  const today = new Date();
  const short = periodShort(period);

  let days: number;
  if (period.view === 'year') {
    const y = Number(period.year);
    const start = new Date(y, 0, 1);
    const end = y === today.getFullYear() ? today : new Date(y, 11, 31);
    days = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
  } else {
    const [y, m] = period.month.split('-').map(Number);
    days = y === today.getFullYear() && m === today.getMonth() + 1
      ? Math.max(1, today.getDate())
      : new Date(y, m, 0).getDate();
  }

  return (
    <>
      <div className="card">
        <div className="card-h">
          <h2>{period.view === 'year' ? `${period.year}年 1–12 月趋势` : '近 6 个月趋势'}</h2>
          <span className="hint" style={{ margin: 0 }}>
            <span style={{ color: 'var(--expense)' }}>■</span> 支出 &nbsp;
            <span style={{ color: 'var(--brand)' }}>■</span> 收入
          </span>
        </div>
        <TrendBars entries={entries} period={period} />
      </div>
      <div className="card">
        <div className="card-h"><h2>{short}支出分类排行</h2></div>
        <CategoryRank entries={entries} period={period} customCategories={customCategories} />
        <div className="stat3" style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
          <div><div className="lbl">{short}笔数</div><div className="val num">{cur.length} 笔</div></div>
          <div><div className="lbl">日均支出</div><div className="val num">{formatMoney(Math.round(total / days))}</div></div>
          <div><div className="lbl">最大单笔</div><div className="val num">{formatMoney(Math.max(0, ...exp.map((e) => e.amountCents)))}</div></div>
        </div>
      </div>
      <div className="card">
        <div className="card-h">
          <h2>{period.view === 'year' ? '全年预算' : '月度预算'}</h2>
          <button type="button" className="mini primary" onClick={onEditBudgets}>设置预算</button>
        </div>
        <BudgetBars entries={entries} period={period} budgets={budgets} />
        <p className="hint">预算只做提醒，不限制记账；超支时进度条会以陶土色提示。</p>
      </div>
    </>
  );
}
