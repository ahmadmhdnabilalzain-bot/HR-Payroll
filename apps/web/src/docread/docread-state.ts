import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import type { GrantId } from "../nav/seats";
import { canAttach, canSignOff, type Who } from "./access";
import { blocks, duplicateOf } from "./duplicate";
import type { FieldKey, ReadLine, ReadResult, Target } from "./types";

/**
 * Documents read, during the demo. One slice: readings (what a file was
 * read as, with the person's corrections) and drafts (what a reading
 * became in a target). File bytes never enter state; a reading keeps
 * the file's hash, name and size, and the read result (text found) for
 * this session only. Nothing here is an approval: "Waiting for a
 * decision" never moves. A draft is signed off by someone other than the
 * person who attached it (enforced here, not only in the screen).
 */
export type Values = Partial<Record<FieldKey, string>>;

export interface Reading {
  id: string;
  bundleId: string | null;
  fileName: string;
  mime: string;
  size: number;
  /** SHA-256 of the file, hex. The only thing the audit line carries. */
  hash: string;
  on: string;
  by: string;
  role: Who;
  target: Target;
  /** What the target is about: a case, a request, a fine, a row. */
  subject: string | null;
  result: ReadResult;
  edits: Values;
  status: "review" | "drafted" | "removed";
  /** Why a duplicate was let through. */
  reason: string;
  draftId: string | null;
}

export type DraftState = "draft" | "handed-over" | "signed-off" |
  "declined";

export interface Draft {
  id: string;
  readingId: string;
  target: Target;
  subject: string | null;
  values: Values;
  lines: ReadLine[];
  state: DraftState;
  by: string;
  role: Who;
  on: string;
  decidedBy: string | null;
  decidedOn: string | null;
  reason: string;
  /** Where it went: a quote id, a fine id, an expiry row id. */
  ref: string | null;
}

export interface DocreadSlice {
  readings: Reading[];
  drafts: Draft[];
}

export type DocreadAction =
  | { type: "docread-add"; readings: Reading[] }
  | { type: "docread-edit"; id: string; by: string; key: FieldKey;
    value: string }
  | { type: "docread-target"; id: string; by: string; target: Target;
    subject: string | null }
  | { type: "docread-reason"; id: string; by: string; reason: string }
  | { type: "docread-prepare"; draft: Draft }
  | { type: "docread-unprepare"; draftId: string }
  | { type: "docread-handover"; draftId: string; ref: string | null }
  | { type: "docread-decide"; draftId: string; verdict: "sign-off" |
    "decline"; by: string; on: string; reason: string }
  | { type: "docread-undecide"; draftId: string }
  | { type: "docread-remove"; id: string; by: string };

export const DOCREAD_INITIAL: DocreadSlice = { readings: [], drafts: [] };

export const isDocreadAction = (t: string): boolean =>
  t.startsWith("docread-");

/** The values as they now stand: read, then corrected. */
export function valuesOf(r: Reading): Values {
  const out: Values = {};
  if (r.result.ok) for (const f of r.result.fields) out[f.key] = f.value;
  return { ...out, ...r.edits };
}

const seenOf = (r: Reading) => ({ id: r.id, hash: r.hash,
  values: valuesOf(r), live: r.status !== "removed" });

/** May this reading be turned into a draft right now? */
export function prepareRefusal(s: DocreadSlice, r: Reading): string | null {
  if (r.status !== "review") return "This reading is not open.";
  const dup = duplicateOf(seenOf(r), s.readings.filter((x) =>
    x.id !== r.id).map(seenOf));
  if (blocks(dup) && r.reason.trim() === "") return "This looks like a " +
    "duplicate. Give a reason to go on.";
  return null;
}

type Host = DocreadSlice & { role: Who; seatGrants: readonly GrantId[];
  readOnly: boolean };

export function reduceDocread<S extends Host>(s: S, a: DocreadAction): S {
  const seat = { role: s.role, grants: s.seatGrants, readOnly: s.readOnly };
  // Only the person who attached a reading changes it.
  const upd = (id: string, f: (r: Reading) => Reading, by?: string): S => ({
    ...s, readings: s.readings.map((r) => r.id === id &&
      (by === undefined || r.by === by) ? f(r) : r) });
  switch (a.type) {
    case "docread-add": {
      const fresh = a.readings.filter((r) =>
        !s.readings.some((x) => x.id === r.id));
      return fresh.length === 0 ? s : { ...s,
        readings: [...s.readings, ...fresh] };
    }
    case "docread-edit":
      return upd(a.id, (r) => r.status !== "review" ? r : { ...r,
        edits: { ...r.edits, [a.key]: a.value } }, a.by);
    case "docread-target":
      return upd(a.id, (r) => r.status !== "review" ? r : { ...r,
        target: a.target, subject: a.subject }, a.by);
    case "docread-reason":
      return upd(a.id, (r) => r.status !== "review" ? r
        : { ...r, reason: a.reason }, a.by);
    case "docread-prepare": {
      const r = s.readings.find((x) => x.id === a.draft.readingId);
      if (r === undefined || prepareRefusal(s, r) !== null ||
        r.by !== a.draft.by || !canAttach(seat, a.draft.target) ||
        s.drafts.some((d) => d.id === a.draft.id)) return s;
      return { ...upd(r.id, (x) => ({ ...x, status: "drafted",
        draftId: a.draft.id })), drafts: [...s.drafts, a.draft] };
    }
    case "docread-unprepare": {
      const d = s.drafts.find((x) => x.id === a.draftId);
      if (d === undefined || d.state !== "draft") return s;
      return { ...upd(d.readingId, (r) => ({ ...r, status: "review",
        draftId: null })), drafts: s.drafts.filter((x) =>
        x.id !== d.id) };
    }
    case "docread-handover":
      return { ...s, drafts: s.drafts.map((d) => d.id === a.draftId &&
        d.state === "draft" ? { ...d, state: "handed-over", ref: a.ref }
        : d) };
    case "docread-decide": {
      const d = s.drafts.find((x) => x.id === a.draftId);
      if (d === undefined || d.state !== "draft") return s;
      // The maker is not the checker, and only the right seat decides.
      if (d.by === a.by) return s;
      if (!canSignOff({ role: s.role, grants: s.seatGrants,
        readOnly: s.readOnly }, d.target)) return s;
      // A decline is recorded only with its reason (decline-reason.ts).
      if (a.verdict === "decline" && !isDeclineReason(a.reason)) return s;
      const reason = a.verdict === "decline" ? cleanReason(a.reason)
        : a.reason;
      return { ...s, drafts: s.drafts.map((x) => x.id !== d.id ? x
        : { ...x, state: a.verdict === "sign-off" ? "signed-off"
          : "declined", decidedBy: a.by, decidedOn: a.on,
        reason }) };
    }
    case "docread-undecide":
      return { ...s, drafts: s.drafts.map((d) => d.id === a.draftId &&
        (d.state === "signed-off" || d.state === "declined") ? { ...d,
          state: "draft", decidedBy: null, decidedOn: null, reason: "" }
        : d) };
    case "docread-remove": {
      const r = s.readings.find((x) => x.id === a.id);
      if (r === undefined || r.status === "removed" || r.by !== a.by) {
        return s;
      }
      const d = r.draftId === null ? undefined : s.drafts.find((x) =>
        x.id === r.draftId);
      if (d !== undefined && d.state !== "draft") return s;
      return { ...upd(a.id, (x) => ({ ...x, status: "removed", edits: {},
        draftId: null, result: { ok: false, reason: "empty",
          message: "Removed." } })),
      drafts: s.drafts.filter((x) => x.readingId !== a.id) };
    }
  }
}
