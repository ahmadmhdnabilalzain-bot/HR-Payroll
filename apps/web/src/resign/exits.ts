import { daysBetween } from "@payroll/engine";
import type { EmploymentEndView } from "../demo/data/moves-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { createT } from "../i18n/t";
import type { PayMoreSource } from "../pay/more/source";
import { acceptedRows, dayLong, type Row } from "./model";

/**
 * What the exit screens read for people who resigned in this session
 * (or whose ending HR recorded) and whose resignation is on record:
 * every step signed, the last one the acceptance. The static exit
 * flows and the moves data hold the seeded leaver; these are added to
 * them by `People > Resignations` (Ending.tsx) and `Pay > Exit`
 * (pay/more/Exit.tsx), in the shapes those screens already use.
 * A person who is not a leaver in the pay data has no checklist and no
 * settlement figure yet; the flow says so.
 */
export type ExitFlow = PayMoreSource["exits"][number];

const display = (iso: string) => ({ iso, display: dayLong(iso) });

export function noticeText(r: Row): string {
  return createT("en")("resign.noticeLine", { days: r.noticeDays,
    from: dayLong(r.sentOn), to: dayLong(r.lastDay) });
}

/** The people steps and the settlement stay with the existing flow. */
export function exitFlowOf(d: DemoData, r: Row): ExitFlow {
  const t = createT("en");
  const days = r.payBy === "" ? 0 : daysBetween(d.people.asOf, r.payBy);
  return { employeeId: r.employeeId, name: r.name, jobText: r.jobText,
    reason: r.reason, lastDay: dayLong(r.lastDay),
    payBy: r.payBy === "" ? "" : dayLong(r.payBy), daysToPay: days,
    noticeText: noticeText(r),
    flags: [
      { id: "pay-by", word: "Note", title: t("resign.flagPayTitle"),
        text: r.payBy === "" ? t("resign.flagPayNone")
          : t("resign.flagPayText", { date: dayLong(r.payBy) }),
        basis: null },
      { id: "not-worked-out", word: "Check",
        title: t("resign.flagSettleTitle"),
        text: t("resign.flagSettleText"), basis: null }] };
}

/** The accepted rows as the exit list's flows. */
export function sessionExits(d: DemoData, s: DemoState,
  seeded: readonly ExitFlow[]): ExitFlow[] {
  const have = new Set(seeded.map((x) => x.employeeId));
  return acceptedRows(d, s).filter((r) => !have.has(r.employeeId))
    .map((r) => exitFlowOf(d, r));
}

/** The accepted rows as employment ends (People > Resignations). */
export function sessionEnds(d: DemoData, s: DemoState):
  EmploymentEndView[] {
  const have = new Set(d.moves.endings().map((e) => e.employeeId));
  return acceptedRows(d, s).filter((r) => !have.has(r.employeeId))
    .map((r) => {
      const by = r.progress.signed[r.progress.signed.length - 1];
      const who = by === undefined ? null : d.people.person(by.by);
      return { employeeId: r.employeeId, personName: r.name,
        kind: "resignation" as const, submittedOn: display(r.sentOn),
        lastWorkingDay: display(r.lastDay), noticeDays: r.noticeDays,
        noticeText: noticeText(r),
        acceptedBy: { employeeId: by?.by ?? "", name: who?.name.en ?? "",
          on: display(by?.on ?? r.sentOn) }, reason: r.reason };
    });
}
