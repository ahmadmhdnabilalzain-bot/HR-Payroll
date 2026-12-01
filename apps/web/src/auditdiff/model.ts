import type { Fils } from "@payroll/engine";
import type { AuditAddition } from "../demo/audit-state";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";

/**
 * Old-to-new views of the changes the demo makes, built from state that
 * holds both sides (the bank account before and after, a signed-off
 * increase's from and to). Nothing is invented: the person who did it
 * and the time come from the audit entry written at the time, and when
 * there is no sign-off step the record says "Saved by", never
 * "Signed off by". No device or network address is held, so none is shown.
 */
export type DiffKind = "iban" | "salary";

export type Side = { text: string } | { fils: Fils };

export interface DiffRecord {
  id: string;
  kind: DiffKind;
  personId: string;
  field: string;
  old: Side;
  now: Side;
  /** Employee id of who did it (null: not recorded). */
  by: string | null;
  /** "Signed off by" for a signed-off step, "Saved by" for a save. */
  byWord: "Signed off by" | "Saved by";
  /** The demo's date, ISO. */
  on: string;
  /** The audit entry's time as the trail shows it, when found. */
  at: string | null;
}

/** Last four characters only: the rest of an IBAN never leaves the data. */
export const maskIban = (iban: string): string => {
  const c = iban.replace(/\s+/g, "");
  return `AE** **** **** **** ***${c.slice(-4)}`;
};

export interface Input {
  data: DemoData;
  state: DemoState;
  /** Before any IBAN was entered: what the record held. */
  baseMasked(employeeId: string): string | null;
  /** The trail's time for the n-th entry added in this session. */
  whenAdded(index: number): string | null;
}

/** Roles that may read these views: no pay for IT, none for the board. */
/** Only HR and the General manager read the old and new values (bank
 * accounts, salaries). A support seat never does (security review, B2):
 * its role is the base employee role, and it holds a support id. */
export const mayReadDiffs = (role: string, readOnly: boolean,
  supportId: string | null = null): boolean =>
  !readOnly && supportId === null && (role === "hr" || role === "gm");

const findAdded = (added: readonly AuditAddition[], action: string,
  subjectId: string): number => added.reduce((at, x, i) =>
  x.action === action && x.subject.id === subjectId ? i : at, -1);

export function diffsFor(i: Input): DiffRecord[] {
  const out: DiffRecord[] = [];
  const added = i.state.auditAdded;
  Object.entries(i.state.ibans).forEach(([id, iban]) => {
    const at = findAdded(added, "pay.iban-saved", id);
    const before = i.baseMasked(id);
    out.push({ id: `iban:${id}`, kind: "iban", personId: id,
      field: "Bank account",
      old: { text: before ?? "None on file" }, now: { text: maskIban(iban) },
      by: at < 0 ? null : added[at]!.actorId, byWord: "Saved by",
      on: at < 0 ? i.data.payCalendar().asOf : added[at]!.on,
      at: at < 0 ? null : i.whenAdded(at) });
  });
  // Sign-offs and their trail entries pair up newest to newest; if an
  // undo has made the counts differ, no time is shown rather than a
  // wrong one.
  const entries = added.flatMap((x, n) => x.action === "pay.plan-signed-off"
    ? [n] : []);
  const paired = entries.length === i.state.planBatches.length;
  i.state.planBatches.forEach((b, j) => {
    const n = paired ? entries[entries.length - 1 - j]! : -1;
    b.items.forEach((it) => out.push({ id: `salary:${b.id}:${it.employeeId}`,
      kind: "salary", personId: it.employeeId, field: "Basic salary",
      old: { fils: it.from }, now: { fils: it.to }, by: b.by,
      byWord: "Signed off by", on: b.on, at: n < 0 ? null : i.whenAdded(n) }));
  });
  return out;
}
