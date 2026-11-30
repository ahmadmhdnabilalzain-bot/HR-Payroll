import type { CalsyncDirection, CalsyncFlag, CalsyncInbound, CalsyncOp }
  from "@payroll/engine";

/**
 * Calendar sync (LEA-021), one slice of the demo store. Live by default (LEDGER
 * 24dm); nothing is
 * connected until HR connects the Demo calendar.
 * Only the labelled Demo calendar exists: its events live here, in the
 * browser. Nothing reads a clock or a random source: every action
 * carries its own date and author. Settings are versioned, newest last.
 */

export interface CalsyncVersion {
  version: number;
  by: string;
  on: string;
  enabled: boolean;
  direction: CalsyncDirection;
}

/** The Demo calendar is connected for the company or for one person. */
export interface CalsyncConnection {
  key: string;
  by: string;
  on: string;
}

/** One event in the Demo calendar. `deleted` is a tombstone. */
export interface DemoEvent {
  uid: string;
  personId: string;
  start: string;
  end: string;
  deleted: boolean;
}

export interface MappingRow {
  remoteUid: string;
  start: string;
  end: string;
  personId: string;
}

export interface BusyBlock {
  remoteUid: string;
  personId: string;
  start: string;
  end: string;
  explain: string;
}

export interface SyncItem {
  kind: "create" | "update" | "delete" | "forget" | "import" | "flag";
  personId: string;
  start: string;
  end: string;
  explain: string;
}

export interface SyncRun {
  id: string;
  on: string;
  by: string;
  direction: CalsyncDirection;
  counts: { created: number; updated: number; deleted: number;
    imported: number; flagged: number; unchanged: number };
  items: SyncItem[];
}

export interface CalsyncState {
  versions: CalsyncVersion[];
  connections: Record<string, CalsyncConnection>;
  remote: DemoEvent[];
  mapping: Record<string, MappingRow>;
  blocks: BusyBlock[];
  log: SyncRun[];
}

export interface CalsyncSlice { calsync: CalsyncState }

export type CalsyncAction =
  | { type: "cal-settings"; by: string; on: string; enabled: boolean;
    direction: CalsyncDirection }
  | { type: "cal-connect"; key: string; by: string; on: string;
    seed: DemoEvent[] }
  | { type: "cal-disconnect"; key: string; by: string; on: string }
  | { type: "cal-sync"; by: string; on: string;
    direction: CalsyncDirection; people: string[];
    outbound: CalsyncOp[]; inbound: CalsyncInbound[];
    flags: CalsyncFlag[]; counts: SyncRun["counts"] }
  | { type: "cal-demo-change"; by: string; on: string; uid: string;
    change: "delete" | "shift" };

export const CALSYNC_INITIAL: CalsyncState = { versions: [],
  connections: {}, remote: [], mapping: {}, blocks: [], log: [] };

export const COMPANY = "company";

export const CALSYNC_DEFAULT = { enabled: true,
  direction: "both" as CalsyncDirection };

export const settingOf = (s: CalsyncState): { enabled: boolean;
  direction: CalsyncDirection } => {
  const v = s.versions.at(-1);
  return v === undefined ? CALSYNC_DEFAULT
    : { enabled: v.enabled, direction: v.direction };
};

/** Who is synced: everyone when the company is connected, else the
 * people connected one by one. */
export const isConnected = (s: CalsyncState, personId: string,
  everyone: readonly string[]): boolean =>
  s.connections[COMPANY] !== undefined
    ? everyone.includes(personId) : s.connections[personId] !== undefined;

const shiftOne = (iso: string): string => {
  const [y, m, d] = iso.split("-").map(Number);
  const n = (d ?? 1) + 1;
  // A demo-only edit: the next day, kept inside the month.
  return `${y}-${String(m).padStart(2, "0")}-${String(
    Math.min(n, 28)).padStart(2, "0")}`;
};

export function reduceCalsync<S extends CalsyncSlice>(s: S,
  a: CalsyncAction): S {
  const c = s.calsync;
  switch (a.type) {
    case "cal-settings":
      return { ...s, calsync: { ...c, versions: [...c.versions, {
        version: c.versions.length + 1, by: a.by, on: a.on,
        enabled: a.enabled, direction: a.direction }] } };
    case "cal-connect": {
      const have = new Set(c.remote.map((e) => e.uid));
      return { ...s, calsync: { ...c,
        connections: { ...c.connections, [a.key]: { key: a.key,
          by: a.by, on: a.on } },
        remote: [...c.remote, ...a.seed.filter((e) =>
          !have.has(e.uid))] } };
    }
    case "cal-disconnect": {
      const { [a.key]: _gone, ...rest } = c.connections;
      return { ...s, calsync: { ...c, connections: rest } };
    }
    case "cal-demo-change":
      return { ...s, calsync: { ...c, remote: c.remote.map((e) =>
        e.uid !== a.uid ? e : a.change === "delete"
          ? { ...e, deleted: true } : { ...e, start: shiftOne(e.start),
            end: shiftOne(e.end) }) } };
    case "cal-sync": {
      const remote = [...c.remote];
      const mapping = { ...c.mapping };
      const put = (e: DemoEvent): void => {
        const i = remote.findIndex((x) => x.uid === e.uid);
        if (i >= 0) remote[i] = e; else remote.push(e);
      };
      for (const o of a.outbound) {
        if (o.kind === "delete" || o.kind === "forget") {
          const at = remote.findIndex((x) => x.uid === o.remoteUid);
          if (at >= 0) remote.splice(at, 1);
          delete mapping[o.leaveUid];
        } else {
          put({ uid: o.remoteUid, personId: o.personId, start: o.start,
            end: o.end, deleted: false });
          mapping[o.leaveUid] = { remoteUid: o.remoteUid, start: o.start,
            end: o.end, personId: o.personId };
        }
      }
      const items: SyncItem[] = [
        ...a.outbound.map((o): SyncItem => ({ kind: o.kind,
          personId: o.personId, start: o.start, end: o.end,
          explain: o.explain })),
        ...a.inbound.map((i): SyncItem => ({ kind: "import",
          personId: i.personId, start: i.start, end: i.end,
          explain: i.explain })),
        ...a.flags.map((f): SyncItem => ({ kind: "flag",
          personId: f.personId, start: c.mapping[f.leaveUid]?.start ?? "",
          end: c.mapping[f.leaveUid]?.end ?? "", explain: f.explain }))];
      const blocks = a.direction === "out" ? c.blocks
        : a.inbound.map((i) => ({ remoteUid: i.remoteUid,
          personId: i.personId, start: i.start, end: i.end,
          explain: i.explain }));
      return { ...s, calsync: { ...c, remote, mapping, blocks,
        log: [...c.log, { id: `sync-${c.log.length + 1}`, on: a.on,
          by: a.by, direction: a.direction, counts: a.counts, items }] } };
    }
  }
}
