import { db, getSettings } from '../db';
import {
  addMonths,
  cycleMonths,
  monthKey,
  newId,
  subEnded,
  todayISO,
  type Entry,
  type Subscription,
} from '../types';

/**
 * 打开 App / 回到前台时调用：把到期的活跃订阅补记为账单，并推进下次扣费日。
 * 同一订阅在同一自然月只生成一条，最多一次补 12 期，防止异常日期造成爆炸。
 */
export async function processDueSubscriptions(now = todayISO()): Promise<number> {
  const [subs, allEntries, cfg] = await Promise.all([
    db.subscriptions.toArray(),
    db.entries.toArray(),
    getSettings(),
  ]);
  const due = subs.filter((s) => s.deleted === 0 && s.active && !subEnded(s) && s.nextDue <= now);
  if (!due.length) return 0;

  const booked = new Set(
    allEntries
      .filter((e) => e.deleted === 0 && e.subscriptionId)
      .map((e) => `${e.subscriptionId}|${monthKey(e.date)}`),
  );
  const ts = Date.now();
  const created: Entry[] = [];
  const updates: Subscription[] = [];

  for (const sub of due) {
    let next = sub.nextDue;
    let guard = 0;
    while (next <= now && (!sub.endDate || next <= sub.endDate) && guard < 12) {
      const key = `${sub.id}|${monthKey(next)}`;
      if (!booked.has(key)) {
        created.push({
          id: newId(),
          date: next,
          amountCents: sub.amountCents,
          type: 'expense',
          category: sub.category,
          note: sub.name,
          createdAt: ts,
          updatedAt: ts,
          deleted: 0,
          deviceId: cfg?.deviceId ?? 'device',
          subscriptionId: sub.id,
        });
        booked.add(key);
      }
      next = addMonths(next, cycleMonths(sub.cycle));
      guard++;
    }
    updates.push({ ...sub, nextDue: next, updatedAt: ts });
  }

  if (created.length) await db.entries.bulkPut(created);
  if (updates.length) await db.subscriptions.bulkPut(updates);
  return created.length;
}

/** 手动把订阅计入本月；不推进扣费日，避免提前记账导致真正的扣费月份漏记。 */
export async function bookSubscriptionNow(sub: Subscription, now = todayISO()): Promise<boolean> {
  if (subEnded(sub)) return false;
  const [all, cfg] = await Promise.all([db.entries.toArray(), getSettings()]);
  const key = `${sub.id}|${monthKey(now)}`;
  if (
    all.some(
      (e) =>
        e.deleted === 0 &&
        e.subscriptionId === sub.id &&
        `${e.subscriptionId}|${monthKey(e.date)}` === key,
    )
  ) {
    return false;
  }
  const ts = Date.now();
  await db.entries.put({
    id: newId(),
    date: now,
    amountCents: sub.amountCents,
    type: 'expense',
    category: sub.category,
    note: sub.name,
    createdAt: ts,
    updatedAt: ts,
    deleted: 0,
    deviceId: cfg?.deviceId ?? 'device',
    subscriptionId: sub.id,
  });
  return true;
}
