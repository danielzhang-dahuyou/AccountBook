import { useMemo, useState, type FormEvent } from 'react';
import {
  categoryColor,
  cycleLabel,
  cycleMonths,
  daysBetween,
  evalAmountExpr,
  formatMoney,
  monthKey,
  subEnded,
  todayISO,
  type CustomCategory,
  type Entry,
  type Subscription,
  type SubCycle,
} from '../types';
import Sheet from './Sheet';
import DateField from './DateField';
import CategoryIcon from './CategoryIcon';
import { categoryIcon } from '../data/icons';

export interface SubDraft {
  name: string;
  amountCents: number;
  cycle: SubCycle;
  category: string;
  nextDue: string;
  endDate: string;
  note: string;
}

interface Props {
  subs: Subscription[];
  entries: Entry[];
  customCategories: CustomCategory[];
  categories: string[];
  onCreate: (draft: SubDraft) => Promise<void>;
  onUpdate: (id: string, draft: SubDraft) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onToggle: (id: string) => Promise<void>;
  onBookNow: (id: string) => Promise<void>;
  onBookDue: () => Promise<void>;
}

export default function SubscriptionPanel(props: Props) {
  const { subs, entries, customCategories, categories } = props;
  const today = todayISO();
  const month = today.slice(0, 7);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [cycle, setCycle] = useState<SubCycle>('month');
  const [category, setCategory] = useState(categories[0] ?? '其他');
  const [nextDue, setNextDue] = useState(today);
  const [endDate, setEndDate] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const active = subs.filter((s) => s.active && !subEnded(s));
  const monthly = active.reduce((acc, s) => acc + Math.round(s.amountCents / cycleMonths(s.cycle)), 0);
  const bookedMonth = entries
    .filter((e) => e.subscriptionId && monthKey(e.date) === month)
    .reduce((a, e) => a + e.amountCents, 0);
  const due = active.filter((s) => s.nextDue <= today);
  const bookedKeys = useMemo(
    () => new Set(entries.filter((e) => e.subscriptionId && monthKey(e.date) === month).map((e) => e.subscriptionId)),
    [entries, month],
  );

  function openCreate() {
    setEditingId(null);
    setName('');
    setAmount('');
    setCycle('month');
    setCategory(categories[0] ?? '其他');
    setNextDue(today);
    setEndDate('');
    setNote('');
    setError('');
    setFormOpen(true);
  }

  function openEdit(s: Subscription) {
    setEditingId(s.id);
    setName(s.name);
    setAmount((s.amountCents / 100).toFixed(2));
    setCycle(s.cycle);
    setCategory(s.category);
    setNextDue(s.nextDue);
    setEndDate(s.endDate ?? '');
    setNote(s.note);
    setError('');
    setFormOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = evalAmountExpr(amount);
    if (!name.trim()) {
      setError('请输入订阅名称');
      return;
    }
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    const dueDate = nextDue || today;
    if (endDate && endDate < dueDate) {
      setError('终止日期不能早于下次扣费日');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const draft: SubDraft = {
        name: name.trim(),
        amountCents: parsed.cents,
        cycle,
        category,
        nextDue: dueDate,
        endDate: endDate || '',
        note: note.trim(),
      };
      if (editingId) await props.onUpdate(editingId, draft);
      else await props.onCreate(draft);
      setFormOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setBusy(false);
    }
  }

  const rank = (s: Subscription) => (subEnded(s) ? 0 : s.active ? 2 : 1);
  const sorted = [...subs].sort((a, b) =>
    rank(a) === rank(b) ? a.nextDue.localeCompare(b.nextDue) : rank(b) - rank(a),
  );

  return (
    <>
      {due.length > 0 && (
        <div className="due-banner">
          <span>有 {due.length} 项订阅已到扣费日（{due.map((s) => s.name).join('、')}）</span>
          <button type="button" className="mini warn" onClick={() => void props.onBookDue()}>
            一键计入到期
          </button>
        </div>
      )}

      <div className="card">
        <div className="card-h">
          <h2>订阅成本</h2>
          <button type="button" className="mini primary" onClick={openCreate}>＋ 新增订阅</button>
        </div>
        <div className="sub-hero">
          <div>
            <div className="hint" style={{ margin: 0 }}>每月固定支出（按周期折算）</div>
            <div className="big num">{formatMoney(monthly)}</div>
          </div>
          <div className="side">
            活跃 <b>{active.length}</b> 项 · 年化 <b className="num">{formatMoney(monthly * 12)}</b>
            <br />本月已记入 <b className="num">{formatMoney(bookedMonth)}</b>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <h2>我的订阅</h2>
          <span className="hint" style={{ margin: 0 }}>到期自动记账，避免漏记</span>
        </div>
        {sorted.length ? (
          sorted.map((s) => {
            const c = categoryColor(s.category, customCategories);
            const d = daysBetween(today, s.nextDue);
            const ended = subEnded(s);
            const statusEl = ended
              ? <span className="tag">已结束</span>
              : !s.active
                ? <span className="tag">已暂停</span>
                : d < 0
                  ? <span className="tag warn">已逾期 {-d} 天</span>
                  : d === 0
                    ? <span className="tag warn">今天扣费</span>
                    : d <= 7
                      ? <span className="tag sub">{d} 天后扣费</span>
                      : <span className="tag">正常</span>;
            const booked = bookedKeys.has(s.id);
            return (
              <div className={`sub-card${s.active && !ended ? '' : ' paused'}`} key={s.id}>
                <div className="sub-top">
                  <div className="sub-ico" style={{ background: `${c}1f`, color: c }}>
                    <CategoryIcon name={categoryIcon(s.category, customCategories)} />
                  </div>
                  <div className="nm">{s.name}</div>
                  <div className="amt num">{formatMoney(s.amountCents)}</div>
                </div>
                <div className="sub-meta">
                  <span>{cycleLabel(s.cycle)}</span><span>·</span><span>{s.category}</span><span>·</span>
                  <span>下次 {s.nextDue}</span>
                  {s.endDate && <><span>·</span><span>截止 {s.endDate}</span></>}
                  {statusEl}
                  {s.note && <span>· {s.note}</span>}
                </div>
                <div className="sub-actions">
                  {!ended && s.active && (booked ? (
                    <button type="button" className="mini" disabled>本月已计入</button>
                  ) : (
                    <button type="button" className="mini primary" onClick={() => void props.onBookNow(s.id)}>立即计入</button>
                  ))}
                  {!ended && (
                    <button type="button" className="mini" onClick={() => void props.onToggle(s.id)}>
                      {s.active ? '暂停' : '恢复'}
                    </button>
                  )}
                  <button type="button" className="mini" onClick={() => openEdit(s)}>编辑</button>
                  <button
                    type="button"
                    className="mini danger"
                    onClick={() => {
                      if (window.confirm(`删除订阅「${s.name}」？已生成的账单会保留。`)) void props.onDelete(s.id);
                    }}
                  >
                    删除
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="empty">还没有订阅，点击「新增订阅」自动生成每月会员账单</div>
        )}
      </div>

      <Sheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? '编辑订阅' : '新增订阅'}
      >
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="sub-name">订阅名称</label>
            <input id="sub-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="例如 Netflix、iCloud+、视频会员" maxLength={40} />
          </div>
          <div className="row">
            <div className="field">
              <label htmlFor="sub-amount">金额（元）</label>
              <input id="sub-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="25.00 或 15+10" />
            </div>
            <div className="field">
              <label htmlFor="sub-cycle">扣费周期</label>
              <select id="sub-cycle" value={cycle} onChange={(e) => setCycle(e.target.value as SubCycle)}>
                <option value="month">每月</option>
                <option value="quarter">每季</option>
                <option value="year">每年</option>
              </select>
            </div>
          </div>
          <div className="row">
            <div className="field">
              <label htmlFor="sub-category">记账分类</label>
              <select id="sub-category" value={category} onChange={(e) => setCategory(e.target.value)}>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="sub-due">下次扣费日</label>
              <DateField id="sub-due" value={nextDue} onChange={setNextDue} required />
            </div>
          </div>
          <div className="field">
            <div className="field-label-row">
              <label htmlFor="sub-end" style={{ marginBottom: 0 }}>终止日期（选填）</label>
              {endDate && <button type="button" className="link" onClick={() => setEndDate('')}>清除</button>}
            </div>
            <DateField id="sub-end" value={endDate} onChange={setEndDate} />
            <p className="hint" style={{ margin: '4px 0 0' }}>设置最后一次扣费日；到期后不再自动记账，适合有期限的会员。</p>
          </div>
          <div className="field">
            <label htmlFor="sub-note">备注</label>
            <input id="sub-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="选填，例如 年付优惠 / 家庭共享" maxLength={80} />
          </div>
          {error && <p className="error-text">{error}</p>}
          <button className="btn primary" type="submit" disabled={busy} style={{ width: '100%', padding: 13 }}>
            {busy ? '保存中…' : '保存订阅'}
          </button>
          <p className="hint">到期日在打开 App 时自动检查并生成带「订阅」标签的账单，同一周期不会重复记账；订阅定义也会备份到私有 Vault。</p>
        </form>
      </Sheet>
    </>
  );
}
