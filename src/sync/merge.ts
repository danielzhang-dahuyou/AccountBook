import type { ConflictRecord, Entry } from '../types';

export interface MergeResult {
  merged: Entry[];
  newConflicts: ConflictRecord[];
  changedLocally: boolean;
}

function contentSignature(e: Entry): string {
  return `${e.date}|${e.amountCents}|${e.type}|${e.category}|${e.note}|${e.tag ?? ''}|${e.subscriptionId ?? ''}|${e.deleted}`;
}

function pickWinner(a: Entry, b: Entry): Entry {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b;
  return a.deviceId >= b.deviceId ? a : b;
}

export function mergeEntries(local: Entry[], remote: Entry[]): MergeResult {
  const localMap = new Map(local.map((e) => [e.id, e]));
  const mergedMap = new Map<string, Entry>();
  const newConflicts: ConflictRecord[] = [];
  let changedLocally = false;

  for (const remoteEntry of remote) {
    const localEntry = localMap.get(remoteEntry.id);
    if (!localEntry) {
      mergedMap.set(remoteEntry.id, remoteEntry);
      changedLocally = true;
      continue;
    }
    const winner = pickWinner(localEntry, remoteEntry);
    mergedMap.set(winner.id, winner);
    if (contentSignature(localEntry) !== contentSignature(remoteEntry)) {
      newConflicts.push({
        key: `${remoteEntry.id}@${winner.updatedAt}`,
        entryId: remoteEntry.id,
        detectedAt: Date.now(),
        localUpdatedAt: localEntry.updatedAt,
        remoteUpdatedAt: remoteEntry.updatedAt,
        winnerUpdatedAt: winner.updatedAt,
      });
    }
    if (contentSignature(localEntry) !== contentSignature(winner)) changedLocally = true;
  }

  for (const [id, localEntry] of localMap) {
    if (!mergedMap.has(id)) {
      mergedMap.set(id, localEntry);
    }
  }

  const merged = [...mergedMap.values()].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt || a.id.localeCompare(b.id),
  );
  return { merged, newConflicts, changedLocally };
}
