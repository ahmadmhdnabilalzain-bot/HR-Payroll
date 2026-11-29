import type { Fils } from "@payroll/engine";
import { fils } from "@payroll/engine";
import type { ReferralRow } from "../../demo/data/referrals";
import { formatDate } from "../../i18n/format";
import { agencyFeeOf, AGENCY_TERMS, EXTRA_PLACEMENTS } from "../data";
import { addDaysIso, daysBetweenIso, isOffice, type DeskCtx, type Viewer }
  from "../ctx";
import { entriesOf, lastEntry, type DeskSlice } from "../log";

export const IDEA = "desk-agency";

export type GuaranteeState = "inside" | "over" | "left-inside" |
  "left-after";

export interface Placement {
  /** The ledger row id, or the placement's own key. */
  key: string;
  agency: string;
  agreementRef: string;
  name: string;
  role: string;
  employeeId: string | null;
  startOn: string;
  leftOn: string | null;
  guaranteeDays: number;
  guaranteeEnds: string;
  state: GuaranteeState;
  /** Days of guarantee left; 0 once it is over. */
  daysLeft: number;
  /** The fee as agreed, in fils. */
  fee: Fils;
  /** Held, followed up and settled: what people did (the log). */
  held: boolean;
  claimTaskId: string | null;
  outcome: "credit" | "replacement" | null;
}

export const STATE_WORD: Record<GuaranteeState, string> = {
  inside: "Inside the guarantee", over: "Guarantee over",
  "left-inside": "Left inside the guarantee",
  "left-after": "Left after the guarantee" };

export const OUTCOME_WORD = { credit: "Credit note received",
  replacement: "Replacement found" } as const;

/** Every agency placement: the fees ledger's, then the ones the
 * ledger does not hold. A placement is one person from one agency. */
export function placementsOf(c: DeskCtx, s: DeskSlice,
  ledger: readonly ReferralRow[],
  basicOf: (employeeId: string) => bigint | null): Placement[] {
  const terms = new Map(AGENCY_TERMS.map((t) => [t.agency, t]));
  const own: Omit<Placement, "guaranteeEnds" | "state" | "daysLeft" |
    "held" | "claimTaskId" | "outcome" | "guaranteeDays" |
    "agreementRef">[] = [];
  for (const r of ledger) {
    if (r.kind !== "agency" || r.employeeId === null ||
      r.joinedOn === null) continue;
    const p = c.person(r.employeeId);
    own.push({ key: r.id, agency: r.sourceName, name: r.candidateName,
      role: p?.role.en ?? r.roleText, employeeId: r.employeeId,
      startOn: r.joinedOn.iso, leftOn: p?.leftOn ?? null,
      fee: r.amount });
  }
  for (const x of EXTRA_PLACEMENTS) {
    const p = x.employeeId === null ? undefined : c.person(x.employeeId);
    own.push({ key: x.key, agency: x.agency, name: x.name,
      role: p?.role.en ?? x.role, employeeId: x.employeeId,
      startOn: x.startOn, leftOn: p?.leftOn ?? x.leftOn,
      fee: agencyFeeOf(fils((x.employeeId === null ? null
        : basicOf(x.employeeId)) ?? x.basicMonthly)) });
  }
  return own.map((o) => {
    const t = terms.get(o.agency);
    const days = t?.guaranteeDays ?? 0;
    const ends = addDaysIso(o.startOn, days);
    const left = o.leftOn !== null;
    const state: GuaranteeState = left
      ? (o.leftOn! <= ends ? "left-inside" : "left-after")
      : (c.asOf <= ends ? "inside" : "over");
    const claim = lastEntry(s, IDEA, "agency-claim", o.key);
    const out = lastEntry(s, IDEA, "agency-settle", o.key);
    return { ...o, agreementRef: t?.agreementRef ?? "", guaranteeDays: days,
      guaranteeEnds: ends, state,
      daysLeft: state === "inside" ? daysBetweenIso(c.asOf, ends) : 0,
      held: state === "left-inside" && entriesOf(s, IDEA, "agency-hold")
        .some((e) => e.ref === o.key),
      claimTaskId: claim === null ? null : String(claim.data["taskId"]),
      outcome: (out === null ? null
        : out.data["outcome"] === "replacement" ? "replacement"
          : "credit") as Placement["outcome"] };
  }).sort((a, b) => b.startOn.localeCompare(a.startOn) ||
    a.key.localeCompare(b.key));
}

/** Fee on hold: left inside the guarantee, held, and not yet settled. */
export const onHold = (p: Placement): boolean =>
  p.state === "left-inside" && p.held && p.outcome === null;

export const totalOnHold = (list: readonly Placement[]): Fils =>
  fils(list.filter(onHold).reduce((n, p) => n + BigInt(p.fee), 0n));

/** Only HR and the General manager see agency fees. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

export const mayAct = mayOpen;

/** The follow-up task, in the words that go to the person who books it
 * with the agency. A proposal: the agreement decides, not this list. */
export function claimTask(p: Placement, today: string): {
  title: string; dueDate: string; note: string } {
  return { title: `Ask ${p.agency} for a credit note or a replacement: ` +
    p.name, dueDate: addDaysIso(today, 7),
  note: `${p.name} left on ${formatDate(p.leftOn ?? today, "en")}, ` +
    `inside the guarantee of ` +
    `${String(p.guaranteeDays)} days in agreement ${p.agreementRef}. ` +
    "Check the agreement's wording first; hold the agency's fee until " +
    "it is settled." };
}
