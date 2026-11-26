/**
 * The real-time port (Ruling 29): it carries a sync cursor for a set of
 * users, never message text; clients then call the sync route, which
 * is the source of truth. The memory hub works in one process only.
 */
export interface RealtimeHub {
  publish(companyId: string, userIds: string[], cursor: number): void;
  subscribe(companyId: string, userId: string,
    onCursor: (c: number) => void): () => void;
}

/** In-process fan-out (one API process; Ruling 29). */
export function memoryHub(): RealtimeHub {
  const subs = new Map<string, Set<(c: number) => void>>();
  const key = (c: string, u: string) => `${c}|${u}`;
  return {
    publish(companyId, userIds, cursor) {
      for (const u of userIds) {
        for (const fn of subs.get(key(companyId, u)) ?? []) fn(cursor);
      }
    },
    subscribe(companyId, userId, onCursor) {
      const k = key(companyId, userId);
      const set = subs.get(k) ?? new Set();
      set.add(onCursor);
      subs.set(k, set);
      return () => {
        set.delete(onCursor);
        if (set.size === 0) subs.delete(k);
      };
    },
  };
}

/** A hub that never delivers: clients fall back to polling. */
export function noopHub(): RealtimeHub {
  return { publish() {}, subscribe: () => () => {} };
}

/** Product defaults, not law: heartbeat and the longest stream. */
export const STREAM_LIMITS = { heartbeatMs: 25000, maxMs: 600000 };
