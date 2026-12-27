import type { Entry } from '../types';
import { monthKey } from '../types';

export function serializeEntries(entries: Entry[]): string {
  const sorted = [...entries].sort((a, b) => a.id.localeCompare(b.id));
  return sorted.map((e) => JSON.stringify(e)).join('\n') + (sorted.length ? '\n' : '');
}

export function parseJSONL(text: string): Entry[] {
  const result: Entry[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    try {
      const value = JSON.parse(line) as Partial<Entry>;
      if (
        typeof value.id === 'string' &&
        typeof value.date === 'string' &&
        typeof value.amountCents === 'number' &&
        Number.isInteger(value.amountCents) &&
        (value.type === 'expense' || value.type === 'income') &&
        typeof value.updatedAt === 'number'
      ) {
        result.push({
          id: value.id,
          date: value.date,
          amountCents: value.amountCents,
          type: value.type,
          category: typeof value.category === 'string' ? value.category : '其他',
          note: typeof value.note === 'string' ? value.note : '',
          createdAt: typeof value.createdAt === 'number' ? value.createdAt : value.updatedAt,
          updatedAt: value.updatedAt,
          deleted: value.deleted === 1 ? 1 : 0,
          deviceId: typeof value.deviceId === 'string' ? value.deviceId : 'unknown',
          ...(typeof value.tag === 'string' && value.tag ? { tag: value.tag } : {}),
          ...(typeof value.subscriptionId === 'string' && value.subscriptionId
            ? { subscriptionId: value.subscriptionId }
            : {}),
        });
      }
    } catch {
      // 忽略损坏的单行，不阻断整月账本读取
    }
  }
  return result;
}

export function groupByMonth(entries: Entry[]): Map<string, Entry[]> {
  const map = new Map<string, Entry[]>();
  for (const entry of entries) {
    const key = monthKey(entry.date);
    const list = map.get(key);
    if (list) list.push(entry);
    else map.set(key, [entry]);
  }
  return map;
}
