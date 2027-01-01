import { useState } from 'react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  categoryColor,
  formatMoney,
  type CustomCategory,
  type Entry,
  type EntryType,
  type Period,
} from '../types';
import Rail, { type RailItem } from './Rail';
import YearMonthTable from './YearMonthTable';
import CategoryIcon from './CategoryIcon';
import { categoryIcon } from '../data/icons';

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function dayLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  return `${m}月${d}日 ${weekday}`;
}

interface Props {
  entries: Entry[];
  customCategories: CustomCategory[];
  period: Period;
  onDelete: (id: string) => void;
  onManageCategories: () => void;
  onPickMonth: (month: string) => void;
}

export default function EntryList({
  entries,
  customCategories,
  period,
  onDelete,
  onManageCategories,
  onPickMonth,
}: Props) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | EntryType>('all');
  const [filterCat, setFilterCat] = useState('all');

  if (period.view === 'year') {
    return (
      <div className="card">
        <YearMonthTable period={period} entries={entries} onPick={onPickMonth} />
      </div>
    );
  }

  const extras = customCategories.filter((c) => c.deleted === 0).map((c) => c.name);
  const categories =
    filterType === 'income'
      ? [...INCOME_CATEGORIES, ...extras]
      : filterType === 'expense'
        ? [...EXPENSE_CATEGORIES, ...extras]
        : [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES, ...extras])];

  const railItems: RailItem[] = [
    { key: 'all', label: '全部分类', active: filterCat === 'all' },
    ...categories.map((c) => ({
      key: c,
      label: c,
      active: filterCat === c,
      color: categoryColor(c, customCategories),
      icon: categoryIcon(c, customCategories),
    })),
  ];

  const q = search.trim().toLowerCase();
  const filtered = entries
    .filter((e) => {
      if (e.date.slice(0, 7) !== period.month) return false;
      if (filterType !== 'all' && e.type !== filterType) return false;
      if (filterCat !== 'all' && e.category !== filterCat) return false;
      if (q && !`${e.category} ${e.note} ${e.tag ?? ''} ${(e.amountCents / 100).toFixed(2)}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  const groups = new Map<string, Entry[]>();
  for (const entry of filtered) {
    const list = groups.get(entry.date);
    if (list) list.push(entry);
    else groups.set(entry.date, [entry]);
  }
  const totalExpense = filtered.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amountCents, 0);
  const totalIncome = filtered.filter((e) => e.type === 'income').reduce((s, e) => s + e.amountCents, 0);

  return (
    <div className="card">
      <div className="period-summary">
        <span>{Number(period.month.slice(5))}月合计</span>
        <span>支出 <b className="num">{formatMoney(totalExpense)}</b></span>
        <span>收入 <b className="num">{formatMoney(totalIncome)}</b></span>
        <span>共 <b>{filtered.length}</b> 笔</span>
      </div>
      <input
        className="search"
        placeholder="搜索分类、备注、标签或金额…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="seg three" style={{ marginBottom: 10 }}>
        {([
          ['all', '全部'],
          ['expense', '支出'],
          ['income', '收入'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={filterType === key ? 'active' : ''}
            onClick={() => { setFilterType(key); setFilterCat('all'); }}
          >
            {label}
          </button>
        ))}
      </div>
      <Rail
        id="catRail"
        variant="chip"
        plain
        items={railItems}
        ariaLabel="选择分类"
        onSelect={setFilterCat}
        manage={{ label: '＋ 自定义分类', onClick: onManageCategories }}
      />

      {!filtered.length ? (
        <div className="empty">没有符合条件的账单</div>
      ) : (
        [...groups.entries()].map(([date, items]) => {
          const expense = items.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amountCents, 0);
          const income = items.filter((e) => e.type === 'income').reduce((s, e) => s + e.amountCents, 0);
          return (
            <div className="day-group" key={date}>
              <div className="day-title">
                <span>{dayLabel(date)}</span>
                <span>
                  {expense > 0 ? `支 ${formatMoney(expense)}` : ''}
                  {expense > 0 && income > 0 ? ' · ' : ''}
                  {income > 0 ? `收 ${formatMoney(income)}` : ''}
                </span>
              </div>
              {items.map((entry) => {
                const c = categoryColor(entry.category, customCategories);
                return (
                  <div className="entry" key={entry.id}>
                    <div className="cat-ico" style={{ background: `${c}1f`, color: c }}>
                      <CategoryIcon name={categoryIcon(entry.category, customCategories)} />
                    </div>
                    <div className="body">
                      <div className="title">{entry.category}{entry.note ? ` · ${entry.note}` : ''}</div>
                      <div className="sub">
                        <span>{entry.tag || (entry.type === 'expense' ? '支出' : '收入')}</span>
                        {entry.subscriptionId && <span className="tag sub">订阅</span>}
                      </div>
                    </div>
                    <div className={`amt num ${entry.type === 'expense' ? 'expense' : 'income'}`}>
                      {entry.type === 'expense' ? '-' : '+'}{formatMoney(entry.amountCents)}
                    </div>
                    <button
                      type="button"
                      className="del"
                      onClick={() => {
                        if (window.confirm('删除这笔账单？')) onDelete(entry.id);
                      }}
                    >
                      删除
                    </button>
                  </div>
                );
              })}
            </div>
          );
        })
      )}
    </div>
  );
}
