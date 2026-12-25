interface PendingDeleteEntry {
  timerId: ReturnType<typeof setTimeout>;
  commit: () => Promise<void>;
  rollback: () => void;
  committed: boolean;
}

const pendingDeletes = new Map<string, PendingDeleteEntry>();

export interface ScheduleUndoableDeleteOptions {
  key: string;
  delayMs?: number;
  commit: () => Promise<void>;
  rollback: () => void;
}

export function scheduleUndoableDelete({
  key,
  delayMs = 5500,
  commit,
  rollback,
}: ScheduleUndoableDeleteOptions): void {
  const existing = pendingDeletes.get(key);
  if (existing) {
    clearTimeout(existing.timerId);
    pendingDeletes.delete(key);
  }

  const entry: PendingDeleteEntry = {
    committed: false,
    rollback,
    commit,
    timerId: setTimeout(() => {
      if (entry.committed) return;
      entry.committed = true;
      pendingDeletes.delete(key);
      void commit();
    }, delayMs),
  };

  pendingDeletes.set(key, entry);
}

export function cancelUndoableDelete(key: string): boolean {
  const entry = pendingDeletes.get(key);
  if (!entry || entry.committed) return false;
  clearTimeout(entry.timerId);
  pendingDeletes.delete(key);
  entry.rollback();
  return true;
}

export async function flushAllPendingDeletes(): Promise<void> {
  const entries = Array.from(pendingDeletes.values());
  pendingDeletes.clear();
  for (const entry of entries) {
    clearTimeout(entry.timerId);
    if (!entry.committed) {
      entry.committed = true;
      await entry.commit();
    }
  }
}

export function getPendingDeleteCount(): number {
  return pendingDeletes.size;
}
