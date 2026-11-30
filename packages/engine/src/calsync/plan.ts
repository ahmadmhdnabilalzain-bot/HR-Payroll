/**
 * Two-way calendar sync, the pure part (LEA-021). Leave becomes outbound
 * busy time ("Out of office", never the type or the reason); a remote
 * event that is not ours becomes an inbound busy block. No clock, no
 * network, no randomness: dates are ISO day strings, compared as text.
 */

export type CalsyncDirection = "out" | "in" | "both";

/** One leave booking. No type and no reason: they never reach here. */
export interface CalsyncLeave {
  uid: string;
  personId: string;
  start: string;
  end: string;
}

/** One event as the remote calendar holds it. */
export interface CalsyncRemote {
  uid: string;
  personId: string;
  start: string;
  end: string;
  deleted: boolean;
}

/** What was last written out: leave uid to the remote uid and dates. */
export type CalsyncMapping = Readonly<Record<string, {
  remoteUid: string; start: string; end: string }>>;

export type CalsyncOpKind = "create" | "update" | "delete" | "forget";

export interface CalsyncOp {
  kind: CalsyncOpKind;
  leaveUid: string;
  remoteUid: string;
  personId: string;
  start: string;
  end: string;
  /** The only text that leaves: fixed. */
  title: "Out of office";
  explain: string;
}

export interface CalsyncInbound {
  remoteUid: string;
  personId: string;
  start: string;
  end: string;
  explain: string;
}

export interface CalsyncFlag {
  kind: "remote-deleted";
  leaveUid: string;
  remoteUid: string;
  personId: string;
  explain: string;
}

export interface CalsyncPlan {
  outbound: CalsyncOp[];
  inbound: CalsyncInbound[];
  flags: CalsyncFlag[];
  counts: { created: number; updated: number; deleted: number;
    imported: number; flagged: number; unchanged: number };
}

export const CALSYNC_TITLE = "Out of office" as const;

/** The stable uid a leave booking carries in a remote calendar. */
export const calsyncRemoteUid = (leaveUid: string): string =>
  `${leaveUid}@calsync`;

const same = (a: { start: string; end: string },
  b: { start: string; end: string }): boolean =>
  a.start === b.start && a.end === b.end;

const span = (x: { start: string; end: string }): string =>
  x.start === x.end ? x.start : `${x.start} to ${x.end}`;

export function calsyncPlan(leave: readonly CalsyncLeave[],
  remote: readonly CalsyncRemote[], mapping: CalsyncMapping,
  direction: CalsyncDirection = "both"): CalsyncPlan {
  const out = direction !== "in";
  const inn = direction !== "out";
  const byRemote = new Map(remote.map((r) => [r.uid, r]));
  const leaveByUid = new Map(leave.map((l) => [l.uid, l]));
  const ours = new Set<string>();
  const outbound: CalsyncOp[] = [];
  const flags: CalsyncFlag[] = [];
  let unchanged = 0;
  const op = (kind: CalsyncOpKind, l: { uid: string; personId: string;
    start: string; end: string }, remoteUid: string, explain: string):
    void => {
    outbound.push({ kind, leaveUid: l.uid, remoteUid,
      personId: l.personId, start: l.start, end: l.end,
      title: CALSYNC_TITLE, explain });
  };
  for (const l of [...leave].sort((a, b) => a.uid.localeCompare(b.uid))) {
    const m = mapping[l.uid];
    const remoteUid = m?.remoteUid ?? calsyncRemoteUid(l.uid);
    ours.add(remoteUid);
    const r = byRemote.get(remoteUid);
    const live = r !== undefined && !r.deleted;
    if (!out) continue;
    if (m === undefined) {
      if (live && same(r, l)) { unchanged += 1; continue; }
      op(live ? "update" : "create", l, remoteUid, live
        ? `Already in the calendar with other dates; set to ${span(l)}.`
        : `New leave ${span(l)}: written as Out of office.`);
    } else if (!live) {
      flags.push({ kind: "remote-deleted", leaveUid: l.uid, remoteUid,
        personId: l.personId, explain: "Removed in the other calendar. " +
          "Not applied: the leave stays; HR decides whether to write " +
          "it again." });
    } else if (same(r, l)) {
      unchanged += 1;
    } else {
      op("update", l, remoteUid, same(m, l)
        ? `Edited in the other calendar; leave wins, set back to ${span(l)}.`
        : `Leave changed to ${span(l)}; the calendar follows.`);
    }
  }
  // Mapped leave that no longer exists: remove what we wrote.
  for (const [uid, m] of Object.entries(mapping).sort(([a], [b]) =>
    a.localeCompare(b))) {
    if (leaveByUid.has(uid)) continue;
    ours.add(m.remoteUid);
    if (!out) continue;
    const r = byRemote.get(m.remoteUid);
    const live = r !== undefined && !r.deleted;
    const person = r?.personId ?? "";
    outbound.push({ kind: live ? "delete" : "forget", leaveUid: uid,
      remoteUid: m.remoteUid, personId: person, start: m.start,
      end: m.end, title: CALSYNC_TITLE, explain: live
        ? "The leave is cancelled; its Out of office entry is removed."
        : "The leave is cancelled and the entry is already gone." });
  }
  const inbound: CalsyncInbound[] = [];
  if (inn) {
    for (const r of [...remote].sort((a, b) => a.uid.localeCompare(b.uid))) {
      if (r.deleted || ours.has(r.uid)) continue;
      inbound.push({ remoteUid: r.uid, personId: r.personId,
        start: r.start, end: r.end, explain: `Busy ${span(r)} in the ` +
          "other calendar; shown as a busy block, title and details " +
          "never read." });
    }
  }
  const n = (k: CalsyncOpKind): number =>
    outbound.filter((o) => o.kind === k).length;
  return { outbound, inbound, flags, counts: { created: n("create"),
    updated: n("update"), deleted: n("delete") + n("forget"),
    imported: inbound.length, flagged: flags.length, unchanged } };
}

/** The mapping after a plan's outbound changes were written. */
export function calsyncApply(mapping: CalsyncMapping,
  plan: CalsyncPlan): CalsyncMapping {
  const next: Record<string, { remoteUid: string; start: string;
    end: string }> = { ...mapping };
  for (const o of plan.outbound) {
    if (o.kind === "delete" || o.kind === "forget") {
      delete next[o.leaveUid];
    } else {
      next[o.leaveUid] = { remoteUid: o.remoteUid, start: o.start,
        end: o.end };
    }
  }
  return next;
}
