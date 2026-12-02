import type { EmiratiGroup, Tri } from "@payroll/engine";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";

/**
 * Emirati records during the demo (LEDGER 24bt): what HR records per
 * person and per company so the rules in the engine can count, and what
 * Nafis needs. One slice, `emirati`, holding only what a person typed:
 * the seeded values are worked out from the workforce data at read time
 * (model.ts), so nothing here edits a demo data file. A change that
 * moves the count (nationality group, skilled post, permit, wage
 * protection or pension state) is a proposal and counts only after a
 * second person signs it off; notes, Nafis records and company facts are
 * HR's own entries and are audited.
 */

/** The record fields that decide who is counted. */
export interface CountPatch {
  group?: EmiratiGroup;
  skilled?: boolean | null;
  /** HR's words for why the post is or is not skilled. */
  skilledReason?: string;
  permit?: Tri;
  wps?: Tri;
  pension?: Tri;
}

export type PendingStatus = "open" | "signed-off" | "declined" |
  "withdrawn";

export interface Pending {
  id: string;
  personId: string;
  patch: CountPatch;
  reason: string;
  by: string;
  on: string;
  status: PendingStatus;
  decidedBy: string | null;
  decidedOn: string | null;
  /** The reason a change was declined with (a decline only). */
  declineReason?: string;
}

export interface NafisPeriod {
  id: string;
  from: string;
  /** Empty: still running. */
  to: string;
  label: string;
}

export interface NafisRecord {
  enrolled: Tri;
  programme: string;
  periods: NafisPeriod[];
  note: string;
}

export interface CompanyRecord {
  /** Told by the Ministry that the 20 to 49 rule applies to it. */
  notified: Tri;
  notifiedOn: string;
  /** The main activity is one of the listed activities. */
  activityListed: Tri;
  /** Site key to emirate code; absent means not recorded. */
  emirates: Record<string, string>;
  /** HR confirmed with the client which target binds the company. */
  regimeConfirmed: boolean;
  regimeNote: string;
}

export interface EmiratiState {
  /** Person id to the count-affecting values that were signed off. */
  applied: Record<string, CountPatch>;
  pending: Pending[];
  nextPending: number;
  notes: Record<string, string>;
  nafis: Record<string, NafisRecord>;
  nextPeriod: number;
  company: CompanyRecord;
  /** Contract-change key to who told Nafis. */
  reported: Record<string, { by: string; on: string }>;
}

export interface EmiratiSlice { emirati: EmiratiState }

export const EMIRATI_INITIAL: EmiratiSlice = { emirati: {
  applied: {}, pending: [], nextPending: 1, notes: {}, nafis: {},
  nextPeriod: 1,
  company: { notified: "unknown", notifiedOn: "", activityListed: "unknown",
    emirates: {}, regimeConfirmed: false, regimeNote: "" },
  reported: {} } };

export type EmiratiOp =
  | { op: "propose"; personId: string; patch: CountPatch; reason: string;
    by: string; on: string }
  | { op: "signoff"; id: string; by: string; on: string }
  /** A decline is recorded only with its reason (decline-reason.ts). */
  | { op: "decline"; id: string; by: string; on: string; reason: string }
  | { op: "withdraw"; id: string; by: string }
  | { op: "note"; personId: string; note: string }
  | { op: "nafis"; personId: string;
    patch: Partial<Omit<NafisRecord, "periods">> }
  | { op: "period-add"; personId: string; from: string; to: string;
    label: string }
  | { op: "period-remove"; personId: string; id: string }
  | { op: "company"; patch: Partial<Omit<CompanyRecord, "emirates">> }
  | { op: "emirate"; site: string; code: string }
  | { op: "reported"; key: string; by: string; on: string }
  | { op: "unreport"; key: string };

export type EmiratiAction = { type: "emirati" } & EmiratiOp;

export const EMPTY_NAFIS: NafisRecord = { enrolled: "unknown",
  programme: "", periods: [], note: "" };

const hasKeys = (p: CountPatch): boolean => Object.keys(p).length > 0;

function decide(e: EmiratiState, id: string, by: string, on: string,
  status: "signed-off" | "declined", why?: string): EmiratiState {
  const p = e.pending.find((x) => x.id === id);
  if (p === undefined || p.status !== "open") return e;
  // The second person: the one who proposed cannot sign it off.
  if (status === "signed-off" && p.by === by) return e;
  const pending = e.pending.map((x) => x.id === id
    ? { ...x, status, decidedBy: by, decidedOn: on,
      ...(why === undefined ? {} : { declineReason: why }) } : x);
  const applied = status === "signed-off"
    ? { ...e.applied, [p.personId]: { ...e.applied[p.personId],
      ...p.patch } } : e.applied;
  return { ...e, pending, applied };
}

function nafisOf(e: EmiratiState, id: string): NafisRecord {
  return e.nafis[id] ?? EMPTY_NAFIS;
}

export function reduceEmirati<S extends EmiratiSlice>(s: S,
  a: EmiratiAction): S {
  const e = s.emirati;
  const put = (next: EmiratiState): S => next === e ? s
    : { ...s, emirati: next };
  switch (a.op) {
    case "propose": {
      if (!hasKeys(a.patch) || a.reason.trim() === "") return s;
      const p: Pending = { id: `emi-${String(e.nextPending)}`,
        personId: a.personId, patch: a.patch, reason: a.reason.trim(),
        by: a.by, on: a.on, status: "open", decidedBy: null,
        decidedOn: null };
      return put({ ...e, pending: [...e.pending, p],
        nextPending: e.nextPending + 1 });
    }
    case "signoff": return put(decide(e, a.id, a.by, a.on, "signed-off"));
    case "decline":
      if (!isDeclineReason(a.reason)) return s;
      return put(decide(e, a.id, a.by, a.on, "declined",
        cleanReason(a.reason)));
    case "withdraw": return put({ ...e, pending: e.pending.map((x) =>
      x.id === a.id && x.status === "open" && x.by === a.by
        ? { ...x, status: "withdrawn" as const } : x) });
    case "note": return put({ ...e, notes: { ...e.notes,
      [a.personId]: a.note } });
    case "nafis": return put({ ...e, nafis: { ...e.nafis,
      [a.personId]: { ...nafisOf(e, a.personId), ...a.patch } } });
    case "period-add": {
      if (a.from === "" || (a.to !== "" && a.to < a.from)) return s;
      const cur = nafisOf(e, a.personId);
      const period: NafisPeriod = { id: `np-${String(e.nextPeriod)}`,
        from: a.from, to: a.to, label: a.label.trim() };
      return put({ ...e, nextPeriod: e.nextPeriod + 1,
        nafis: { ...e.nafis, [a.personId]: { ...cur,
          periods: [...cur.periods, period] } } });
    }
    case "period-remove": {
      const cur = nafisOf(e, a.personId);
      return put({ ...e, nafis: { ...e.nafis, [a.personId]: { ...cur,
        periods: cur.periods.filter((x) => x.id !== a.id) } } });
    }
    case "company": return put({ ...e, company: { ...e.company,
      ...a.patch } });
    case "emirate": return put({ ...e, company: { ...e.company,
      emirates: { ...e.company.emirates, [a.site]: a.code } } });
    case "reported": return put({ ...e, reported: { ...e.reported,
      [a.key]: { by: a.by, on: a.on } } });
    case "unreport": {
      const { [a.key]: _gone, ...rest } = e.reported;
      return put({ ...e, reported: rest });
    }
  }
}
