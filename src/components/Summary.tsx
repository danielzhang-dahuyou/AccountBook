import { formatMoney, monthKey, type BudgetItem, type CustomCategory, type Entry } from '../types';
import { BudgetBars, CategoryRank, SixMonthBars } from './StatsBlocks';

interface Props {
  entries: Entry[];
  customCategories: CustomCategory[];
  budgets: BudgetItem[];
  month: string;
  onEditBudgets: () => void;
}

export default function Summary({ entries, customCategories, budgets, month, onEditBudgets }: Props) {
  const cur = entries.filter((e) => monthKey(e.date) === month);
  const exp = cur.filter((e) => e.type === 'expense');
  const total = exp.reduce((s, e) => s + e.amountCents, 0);
  const days = Number(month.slice(5, 7)) === Number(new Date().getMonth()) + 1
    ? Math.max(1, Number(new Date().getDate()))
    : 30;

  return (
    <>
      <div className="card">
        <div className="card-h">
          <h2>近 6 个月趋势</h2>
          <span className="hint" style={{ margin: 0 }}>
            <span style={{ color: 'var(--expense)' }}>■</span> 支出 &nbsp;
            <span style={{ color: 'var(--brand)' }}>■</span> 收入
          </span>
        </div>
        <SixMonthBars entries={entries} />
      </div>
      <div className="card">
        <div className="card-h"><h2>支出分类排行</h2></div>
        <CategoryRank entries={entries} month={month} customCategories={customCategories} />
        <div className="stat3" style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
          <div><div className="lbl">本月笔数</div><div className="val num">{cur.length} 笔</div></div>
          <div><div className="lbl">日均支出</div><div className="val num">{formatMoney(Math.round(total / days))}</div></div>
          <div><div className="lbl">最大单笔</div><div className="val num">{formatMoney(Math.max(0, ...exp.map((e) => e.amountCents)))}</div></div>
        </div>
      </div>
      <div className="card">
        <div className="card-h">
          <h2>月度预算</h2>
          <button type="button" className="mini primary" onClick={onEditBudgets}>设置预算</button>
        </div>
        <BudgetBars entries={entries} month={month} budgets={budgets} />
        <p className="hint">预算只做提醒，不限制记账；超支时进度条会以陶土色提示。</p>
      </div>
    </>
  );
}
