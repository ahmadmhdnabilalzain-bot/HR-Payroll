import type { Role } from "../demo/state";
import type { PunchDirection } from "@payroll/time-client/devices";
import type {
  ReaderFailure,
  SyncError,
} from "@payroll/time-client/devices";

/**
 * Live reader sync (Demo connector): the switch, the sync log and the
 * punches the Demo reader booked in the attendance register (source
 * "reader"). Off by default and empty, so the default story is
 * unchanged until HR or IT switches it on. Nothing here reads a clock:
 * each run carries the demo time it ran to. The reader registry is the
 * devices module's (`punchDevices`); punches no one matches go to its
 * match page (`devicePunches`), never kept twice here.
 */
export interface ReaderRunRec {
  /** `rs-3`: the third run. */
  id: string;
  deviceCode: string;
  /** The connector's name on screen ("Demo reader"). */
  connector: string;
  status: "ok" | "failed";
  failure: ReaderFailure | null;
  attempt: number;
  /** The failed run this one tried again. */
  retryOf: string | null;
  /** True once a later run tried this failed one again. */
  retried: boolean;
  cursorBefore: string | null;
  cursorAfter: string | null;
  /** The demo time (Dubai) the run reached to. */
  until: string;
  pulled: number;
  matched: number;
  unmatched: number;
  duplicates: number;
  errors: SyncError[];
}

/** One punch booked in the attendance register from the reader. */
export interface ReaderPunchRec {
  id: string;
  runId: string;
  employeeId: string;
  deviceCode: string;
  badge: string;
  /** Dubai wall time, `YYYY-MM-DDTHH:MM:SS`. */
  at: string;
  /** The same instant in UTC. */
  atUtc: string;
  direction: PunchDirection | null;
  source: "reader";
}

export interface ReaderSyncSetting {
  /** The setup switch "Biometric reader sync"; off by default. */
  on: boolean;
  /** Where the next run starts (Dubai time); null before the first. */
  cursor: string | null;
}

export interface ReaderSlice {
  readerSync: ReaderSyncSetting;
  readerRuns: ReaderRunRec[];
  readerPunches: ReaderPunchRec[];
}

export const READER_INITIAL: ReaderSlice = {
  readerSync: { on: false, cursor: null },
  readerRuns: [],
  readerPunches: [],
};

export type ReaderAction =
  | { type: "rs-switch"; on: boolean; by: string; role: Role }
  | { type: "rs-run"; run: Omit<ReaderRunRec, "id" | "retried">;
    punches: Omit<ReaderPunchRec, "id" | "runId">[] };

const later = (a: string | null, b: string | null): string | null =>
  a === null ? b : b === null ? a : (a > b ? a : b);

export function reduceReader<S extends ReaderSlice>(s: S,
  a: ReaderAction): S {
  switch (a.type) {
    case "rs-switch":
      // The seats the screens offer it to: the Readers page (HR, IT) and
      // the b6 switches page (HR, the General manager).
      if (a.role !== "hr" && a.role !== "gm" && a.role !== "it") return s;
      if (s.readerSync.on === a.on) return s;
      return { ...s, readerSync: { ...s.readerSync, on: a.on } };
    case "rs-run": {
      if (!s.readerSync.on) return s;
      const n = s.readerRuns.length + 1;
      const id = `rs-${n}`;
      const run: ReaderRunRec = { ...a.run, id, retried: false };
      const runs = s.readerRuns.map((r) => r.id === a.run.retryOf
        ? { ...r, retried: true } : r);
      const base = s.readerPunches.length;
      const punches = a.punches.map((p, i) => ({ ...p,
        id: `rp-${n}-${base + i + 1}`, runId: id }));
      const cursor = run.status === "ok"
        ? later(s.readerSync.cursor, run.cursorAfter) : s.readerSync.cursor;
      return { ...s, readerSync: { ...s.readerSync, cursor },
        readerRuns: [...runs, run],
        readerPunches: [...s.readerPunches, ...punches] };
    }
  }
}
