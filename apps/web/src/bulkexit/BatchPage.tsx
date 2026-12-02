import {
  fils,
  GRATUITY_PACKS,
  settleRow,
  type SettleRow,
  type SettlementResult,
} from "@payroll/engine";
import { useToast } from "../ui/Toast";
import { Card } from "../ui/kit";
import { Page, Status } from "./bits";
import { factsFor } from "./facts";
import { RowsTable } from "./Import";
import { paymentsOf, runOf, type BookedRow } from "./model";
import type { Bulk } from "./useBulk";
import b from "../ui/button.module.css";
import s from "./bulk.module.css";

/**
 * A booked row worked out again from its own inputs, for the working
 * in the explain drawer. The figures shown are the booked ones; the
 * engine's run gives the trace, and must agree with them.
 */
function rowOf(o: Bulk, r: BookedRow, i: number): SettleRow {
  const f = factsFor(o.company, o.state)(r.employeeId);
  const input = { employeeId: r.employeeId, lastDay: r.lastDay,
    reason: r.reason, unpaidLeaveDays: r.unpaidLeaveDays,
    unusedLeaveHundredths: r.unusedLeaveHundredths };
  const again = f === null ? null
    : settleRow(i + 2, input, f, GRATUITY_PACKS);
  const base: SettlementResult = again !== null && !("code" in again)
    ? again.result : { gratuity: fils(0n), leavePay: fils(0n),
      total: fils(0n), outcome: "paid", reason: "", notComputed: [] };
  return { line: i + 2, input, trace: again !== null &&
    !("code" in again) ? again.trace : [],
  result: { ...base, gratuity: fils(BigInt(r.gratuity)),
    leavePay: fils(BigInt(r.leavePay)), total: fils(BigInt(r.total)) } };
}

/** `#/bulkexit/BS-0001`: a booked batch, read only, with its undo. */
export function BatchPage(p: { o: Bulk; id: string }) {
  const { o } = p;
  const toast = useToast();
  const x = o.state.bulkExit.batches.find((y) => y.id === p.id);
  if (x === undefined) {
    return (
      <Page title={o.say("batch.title", { id: p.id })}>
        <Card informational pad="md">
          <p className={s.note}>{o.say("batch.notFound")}</p>
        </Card>
        <p><a href="#/bulkexit">{o.say("batch.back")}</a></p>
      </Page>
    );
  }
  const b2 = o.state.bulkExit;
  const locked = x.rows.some((r) => paymentsOf(b2, r.employeeId).length >
    0 || runOf(b2, r.employeeId) !== undefined);
  const mayUndo = o.hr && x.undone === null && x.booked.by === o.me;
  return (
    <Page title={o.say("batch.title", { id: x.id })}>
      <p className={s.actions}>
        <Status state={x.undone === null ? "booked" : "undone"}
          say={o.say} />
        <span>{o.say("batch.booked", { who: o.name(x.booked.by),
          date: o.day(x.booked.on) })}</span>
      </p>
      {x.undone !== null && (
        <p className={s.muted}>{o.say("batch.undone", {
          who: o.name(x.undone.by), date: o.day(x.undone.on) })}</p>)}
      <Card container pad="none">
        <RowsTable o={o} rows={x.rows.map((r, i) => rowOf(o, r, i))} />
      </Card>
      {mayUndo && (locked
        ? <p className={s.muted}>{o.say("batch.cannotUndo")}</p>
        : <p><button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => {
            o.act({ type: "bx-unbook", id: x.id, by: o.me,
              on: o.stamp() });
            toast.show(o.say("toast.unbooked"));
          }}>{o.say("batch.undo")}</button></p>)}
      <p className={s.actions}>
        <a href="#/bulkexit">{o.say("batch.back")}</a>
        <a href="#/bulkexit/resettle">{o.say("imp.toResettle")}</a>
      </p>
    </Page>
  );
}
