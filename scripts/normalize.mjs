import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'data');
const WRITE = process.argv.includes('--write');
const TOMBSTONE_TTL_DAYS = 90;

function listMonthFiles() {
  if (!fs.existsSync(DATA_DIR)) return [];
  const files = [];
  for (const year of fs.readdirSync(DATA_DIR, { withFileTypes: true })) {
    if (!year.isDirectory() || !/^\d{4}$/.test(year.name)) continue;
    const yearDir = path.join(DATA_DIR, year.name);
    for (const item of fs.readdirSync(yearDir, { withFileTypes: true })) {
      if (item.isFile() && /^\d{2}\.jsonl$/.test(item.name)) {
        files.push(path.join(yearDir, item.name));
      }
    }
  }
  return files.sort();
}

function readEntries(file) {
  const rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const text = line.trim();
    if (!text) continue;
    try {
      const obj = JSON.parse(text);
      if (typeof obj.id === 'string' && typeof obj.date === 'string' &&
          Number.isInteger(obj.amountCents) && (obj.type === 'expense' || obj.type === 'income') &&
          typeof obj.updatedAt === 'number') {
        rows.push({
          id: obj.id,
          date: obj.date,
          amountCents: Math.abs(obj.amountCents),
          type: obj.type,
          category: typeof obj.category === 'string' && obj.category ? obj.category : '其他',
          note: typeof obj.note === 'string' ? obj.note : '',
          createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : obj.updatedAt,
          updatedAt: obj.updatedAt,
          deleted: obj.deleted === 1 ? 1 : 0,
          deviceId: typeof obj.deviceId === 'string' ? obj.deviceId : 'unknown',
        });
      }
    } catch {
      // 跳过损坏行
    }
  }
  return rows;
}

const files = listMonthFiles();
const byId = new Map();
let rawCount = 0;

for (const file of files) {
  for (const entry of readEntries(file)) {
    rawCount++;
    const prev = byId.get(entry.id);
    if (!prev || entry.updatedAt > prev.updatedAt ||
        (entry.updatedAt === prev.updatedAt && entry.deviceId >= prev.deviceId)) {
      byId.set(entry.id, entry);
    }
  }
}

const cutoff = Date.now() - TOMBSTONE_TTL_DAYS * 24 * 3600 * 1000;
const kept = new Map();
let expiredTombstones = 0;
for (const [id, entry] of byId) {
  if (entry.deleted === 1 && entry.updatedAt < cutoff) expiredTombstones++;
  else kept.set(id, entry);
}

const byMonth = new Map();
for (const entry of kept.values()) {
  const month = entry.date.slice(0, 7);
  if (!byMonth.has(month)) byMonth.set(month, []);
  byMonth.get(month).push(entry);
}

const categoryTotals = new Map();
let totalExpense = 0;
let totalIncome = 0;
for (const entry of kept.values()) {
  if (entry.deleted === 1) continue;
  if (entry.type === 'expense') {
    totalExpense += entry.amountCents;
    categoryTotals.set(entry.category, (categoryTotals.get(entry.category) ?? 0) + entry.amountCents);
  } else {
    totalIncome += entry.amountCents;
  }
}

const fmt = (cents) => `¥${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
console.log(`扫描 ${files.length} 个月份文件，原始 ${rawCount} 条`);
console.log(`去重后 ${byId.size} 条，清理过期删除标记 ${expiredTombstones} 条，保留 ${kept.size} 条`);
console.log(`累计支出 ${fmt(totalExpense)}，累计收入 ${fmt(totalIncome)}`);
for (const [cat, cents] of [...categoryTotals.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${cat}: ${fmt(cents)}`);
}

if (WRITE) {
  for (const file of files) fs.unlinkSync(file);
  for (const [month, rows] of byMonth) {
    const year = month.slice(0, 4);
    const mm = month.slice(5, 7);
    const dir = path.join(DATA_DIR, year);
    fs.mkdirSync(dir, { recursive: true });
    const sorted = rows.sort((a, b) => a.id.localeCompare(b.id));
    const text = sorted.map((e) => JSON.stringify(e)).join('\n') + (sorted.length ? '\n' : '');
    fs.writeFileSync(path.join(dir, `${mm}.jsonl`), text, 'utf8');
  }
  console.log('已写回 data/（变更可通过 git diff 审查并回滚）');
} else {
  console.log('预览模式，未修改文件；加 --write 参数写回');
}
