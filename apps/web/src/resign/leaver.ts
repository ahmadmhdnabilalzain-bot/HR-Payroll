import {
  accruedHalves,
  addDays,
  balanceHalves,
  calculateSettlement,
  fils,
  GRATUITY_PACKS,
  type Fils,
} from "@payroll/engine";
import type { ExplainRule, Explanation, SourceStatus }
  from "../components/explain/types";
import type { MoveChecklistItem } from "../demo/data/moves-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { annualNow } from "../demo/time-off";
import { fillW, type LifeWords } from "./life-words";
import type { Row } from "./model";

/**
 * What a person whose resignation is on record gets: the leaver
 * checklist (the seeded leaver's steps, dated from the agreed last
 * day) and a settlement figure worked out by the engine from the
 * person's basic pay, joining date and unused leave. Only for people
 * who are not the seeded leaver, so the headline settlement
 * (191,702.27) is never touched. Pure: dates come in as ISO.
 */
export interface Settle {
  gratuity: Fils;
  leavePay: Fils;
  total: Fils;
  basic: Fils;
  unusedDays: number;
  outcome: string;
  reason: string;
  notComputed: string[];
}

const POLICY = { accrual: "monthly" as const, annualDays: 30,
  joiningYearProRata: true };

/** The checklist, dated from the agreed last day. */
export function leaverItems(r: Row, W: LifeWords,
  day: (iso: string) => string): MoveChecklistItem[] {
  const last = r.lastDay;
  const at = (iso: string) => ({ iso, display: day(iso) });
  const item = (key: string, label: string, ownerRole:
    MoveChecklistItem["ownerRole"], owner: string, due: string,
  done: string | null = null): MoveChecklistItem => ({ key, label,
    ownerRole, ownerText: owner, dueOn: at(due),
    doneOn: done === null ? null : at(done),
    state: done === null ? "open" : "done",
    dueText: done === null ? fillW(W.dueOn, { date: day(due) })
      : fillW(W.doneOn, { date: day(done) }), note: null });
  const acceptedOn = r.progress.signed[r.progress.signed.length - 1]?.on
    ?? r.sentOn;
  return [
    item("accepted", W.stepAccepted, "hr", W.ownerHr, acceptedOn,
      acceptedOn),
    item("handover", W.stepHandover, "manager", W.ownerManager,
      addDays(last, -1)),
    item("exit-interview", W.stepExit, "hr", W.ownerHr, addDays(last, -2)),
    item("assets", W.stepAssets, "it", W.ownerIt, last),
    item("access", W.stepAccess, "it", W.ownerIt, last),
    item("clearance", W.stepClear, "finance", W.ownerFinance, last),
    item("calculate-settlement", W.stepCalc, "hr", W.ownerHr,
      addDays(last, 4)),
    item("pay-settlement", W.stepPay, "finance", W.ownerFinance,
      r.payBy === "" ? addDays(last, 14) : r.payBy),
    item("certificate", W.stepCert, "hr", W.ownerHr,
      r.payBy === "" ? addDays(last, 14) : r.payBy),
    item("visa-cancel", W.stepVisa, "hr", W.ownerHr, addDays(last, 30)),
  ];
}

/** The list id the checklist's marks are kept under. */
export const listIdOf = (r: Pick<Row, "id">): string => `resign-${r.id}`;

/** The settlement, or null when there is no basic pay on file. */
export function settlementOf(d: DemoData, s: DemoState, r: Row):
  { settle: Settle; trace: { rules: { status: string }[] }[] } | null {
  const p = d.people.person(r.employeeId);
  const slip = d.people.payslip(r.employeeId);
  const basicLine = slip?.lines.find((l) => l.kind === "basic");
  if (p === null || basicLine === undefined) return null;
  const bal = annualNow(d, s, r.employeeId);
  const upTo = r.lastDay > "2026-12-31" ? "2026-12-31" : r.lastDay;
  const accrued = accruedHalves(POLICY, p.joinedOn, 2026, upTo);
  const left = balanceHalves({ accruedHalves: accrued, carriedHalves: 0,
    carriedExpiresOn: null, adjustmentHalves: 0, taken: [],
    pendingHalves: (bal?.takenHalves ?? 0) + (bal?.pendingHalves ?? 0),
    asOf: upTo }).availableHalves;
  const halves = Math.max(0, left);
  const out = calculateSettlement({ gratuity: { joiningDate: p.joinedOn,
    lastWorkingDate: r.lastDay, unpaidLeaveDays: 0,
    lastBasicMonthly: basicLine.amountFils,
    workerClass: p.uaeNational ? "uae-national" : "expat-full-time" },
  unusedLeaveDays: { num: BigInt(halves), den: 2n } }, GRATUITY_PACKS);
  const v = out.value;
  return { settle: { gratuity: v.gratuity, leavePay: v.leavePay,
    total: v.total, basic: fils(basicLine.amountFils),
    unusedDays: halves / 2, outcome: v.outcome, reason: v.reason,
    notComputed: v.notComputed }, trace: out.trace };
}

/** The settlement as the shared explain panel's working. */
export function settlementExplain(r: Row, x: NonNullable<
  ReturnType<typeof settlementOf>>, W: LifeWords, name: string,
day: (iso: string) => string, joinedOn: string): Explanation {
  const z = x.settle;
  const allOfficial = x.trace.every((l) => l.rules.every((q) =>
    q.status === "official"));
  const status: SourceStatus = allOfficial ? "official" : "convention";
  const rules: ExplainRule[] = [{ text: W.explainRule, status,
    statusLabel: null, citation: null }];
  const money = (f: Fils) => ({ kind: "money" as const, fils: f });
  return { id: `resign-settle:${r.id}`,
    title: fillW(W.explainTitle, { name }), subject: name,
    summary: fillW(W.explainSummary, { date: day(r.lastDay) }),
    result: { label: W.settleTotal, value: money(z.total) },
    inputs: [
      { label: W.explainBasic, value: money(z.basic),
        from: W.explainBasic },
      { label: W.explainJoined, value: { kind: "text", text:
        day(joinedOn) }, from: W.explainJoined },
      { label: W.explainLast, value: { kind: "text", text:
        day(r.lastDay) }, from: W.explainLast },
      { label: W.explainLeave, value: { kind: "count", n: z.unusedDays,
        text: String(z.unusedDays) }, from: W.explainLeave }],
    rules,
    steps: [
      { text: W.settleGratuity, value: money(z.gratuity), op: "add" },
      { text: W.settleLeave, value: money(z.leavePay), op: "add" },
      { text: W.settleTotal, value: money(z.total), op: "total" }],
    notComputed: z.notComputed, scope: W.explainScope };
}
