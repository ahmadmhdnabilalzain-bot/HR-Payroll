import {
  clearanceOf,
  regulatedSteps,
  settlementBeside,
  type Clearance,
  type ExitRecord,
  type RegStep,
  type SettlementBeside,
} from "./data";
import { addDays } from "@payroll/engine";
import { settlementTotal } from "../../demo/figures";
import { assetsOf } from "../../it/model";
import { itemsNow } from "../../people/moves/view";
import type { Intel } from "./useIntel";

/** Public holidays of the demo calendar in the 45 days after a date. */
export function holidaysAfter(i: Intel, from: string): string[] {
  const out: string[] = [];
  for (let n = 1; n <= 45; n += 1) {
    const day = addDays(from, n);
    if (i.d.people.holidayOn(day) !== null) out.push(day);
  }
  return out;
}

export interface ExitView {
  record: ExitRecord;
  steps: RegStep[];
  clearance: Clearance;
  /** The settlement beside its clearance; null for a plan with none. */
  beside: SettlementBeside | null;
  settlementFils: bigint | null;
  leaverId: string | null;
  name: string;
  title: string;
}

/** The ending of one person, as the exit pages draw it. */
export function exitViewOf(i: Intel, employeeId: string): ExitView | null {
  const rec = i.is.endings.find((e) => e.employeeId === employeeId);
  if (rec === undefined) return null;
  const regulated = i.is.regulated[employeeId] ?? "none";
  const record: ExitRecord = { ...rec, regulated };
  const on = i.is.settings.flags["exit.regulated"];
  const steps = on ? regulatedSteps(record, i.today,
    rec.noticeReceivedOn === null ? [] : holidaysAfter(i,
      rec.noticeReceivedOn)) : [];
  const leaver = i.d.moves.leavers().find((l) => l.employeeId ===
    employeeId);
  const rows = leaver === undefined ? [] : itemsNow(leaver.id, leaver.items,
    i.s);
  const done = new Set(i.is.accessDone[employeeId] ?? []);
  const clearance = clearanceOf({
    checklistOpen: rows.filter((r) => r.state !== "done" &&
      ["assets", "access", "clearance", "handover"].includes(r.item.key))
      .map((r) => r.item.label),
    equipmentHeld: leaver === undefined ? 0 :
      assetsOf(i.d, i.s, employeeId).length,
    accessOpen: i.is.settings.accessSystems.filter((x) => !done.has(x)),
    knowledgeOpen: i.is.settings.flags["exit.knowledge"] &&
      i.is.knowledge[employeeId] === undefined,
    regulatedOpen: steps.filter((x) => x.state === "open" ||
      x.state === "overdue").map((x) => x.title) });
  const fils = leaver === undefined ? null : settlementTotal(
    leaver.settlement.total.value, i.s, employeeId);
  const beside = leaver === undefined || fils === null ? null :
    settlementBeside({ total: String(fils),
      dueOn: leaver.settlement.dueOn.iso }, i.today, clearance);
  const p = i.d.people.person(employeeId);
  return { record, steps, clearance, beside, settlementFils: fils,
    leaverId: leaver?.id ?? null, name: p?.name.en ?? employeeId,
    title: p?.role.en ?? "" };
}
