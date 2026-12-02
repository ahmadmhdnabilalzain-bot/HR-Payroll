import { fils } from "@payroll/engine";
import { useState } from "react";
import type { Sheet } from "../lib/xlsx";
import { DownloadData } from "../ui/DownloadData";
import { useToast } from "../ui/Toast";
import { Card } from "../ui/kit";
import { Explainable } from "../components/explain";
import { Amt, NotPayroll, Page, Status } from "./bits";
import { balanceExplain } from "./explain";
import { leaversOf, lineBalance } from "./facts";
import { paymentsOf, runState, type ResettleRun } from "./model";
import type { Bulk } from "./useBulk";
import b from "../ui/button.module.css";
import s from "./bulk.module.css";

/** The run's file: one line a person, "Not a payroll" in its title.
 * Hide amounts masks the money column (exportData does). */
export function runSheet(r: ResettleRun, name: (id: string) => string,
  say: Bulk["say"]): Sheet {
  return { name: r.id, title: say("run.file", { id: r.id }),
    header: [say("col.person"), "employee_id", say("col.amount")],
    rows: r.lines.map((l) => [name(l.employeeId), l.employeeId,
      { fils: fils(BigInt(l.amount)) }]),
    total: [say("run.total"), "", { fils: fils(BigInt(r.lines.reduce(
      (n, l) => n + l.amount, 0))) }],
    money: [2] };
}

function Steps(p: { o: Bulk; r: ResettleRun }) {
  const { o, r } = p;
  const at = (x: { by: string; on: string }) =>
    ({ who: o.name(x.by), date: o.day(x.on) });
  return (
    <Card informational pad="md">
      <ul className={s.where}>
        <li>{o.say("run.made", at(r.made))}</li>
        {r.signed !== null && <li>{o.say("run.signed", at(r.signed))}</li>}
        {r.declined !== null && <li>{o.say("run.declined", { ...at(
          r.declined), reason: r.declined.reason })}</li>}
        {r.paid !== null && <li>{o.say("run.paid", { ...at(r.paid),
          ref: r.paid.ref })}</li>}
      </ul>
    </Card>
  );
}

function Actions(p: { o: Bulk; r: ResettleRun }) {
  const { o, r } = p;
  const toast = useToast();
  const [why, setWhy] = useState("");
  const [ref, setRef] = useState("");
  const st = runState(r);
  const go = (a: Parameters<Bulk["act"]>[0], word: string): void => {
    o.act(a);
    toast.show(o.say(word));
  };
  const base = { id: r.id, by: o.me, on: o.stamp() };
  const mine = (x: { by: string } | null): boolean => x?.by === o.me;
  return (
    <div className={s.form}>
      {o.gm && st === "waiting" && (r.made.by === o.me
        ? <p className={s.muted}>{o.say("run.notYours")}</p> : (<>
          <p className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => go({ type: "bx-run-sign", ...base },
                "toast.signed")}>{o.say("run.sign")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              disabled={why.trim().length < 3}
              onClick={() => go({ type: "bx-run-decline", ...base,
                reason: why }, "toast.declined")}>
              {o.say("run.decline")}</button>
          </p>
          <label className={s.field}>{o.say("run.declineWhy")}
            <input value={why} maxLength={200}
              onChange={(e) => setWhy(e.target.value)} /></label>
        </>))}
      {o.hr && st === "signed-off" && (<>
        <label className={s.field}>{o.say("run.ref")}
          <input value={ref} maxLength={80} dir="ltr"
            onChange={(e) => setRef(e.target.value)} /></label>
        <p><button type="button" className={`${b.btn} ${b.primary}`}
          disabled={ref.trim().length < 2}
          onClick={() => go({ type: "bx-run-paid", ...base, ref },
            "toast.paid")}>{o.say("run.paidAct")}</button></p>
      </>)}
      {((st === "signed-off" && mine(r.signed)) ||
        (st === "declined" && mine(r.declined))) && (
        <p><button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => go({ type: "bx-run-undo", ...base },
            "toast.undone")}>{o.say("run.undo")}</button></p>)}
    </div>
  );
}

/** A line's amount with its working: the settlement less the
 * payments at exit, which is what the line pays. */
function LineAmt(p: { o: Bulk; id: string; amount: number }) {
  const { o } = p;
  const l = leaversOf(o.company, o.state).find((x) =>
    x.employeeId === p.id);
  const ex = l === undefined ? undefined : balanceExplain(
    { ...l, ...lineBalance(o.state, l) }, o.name(p.id),
    paymentsOf(o.state.bulkExit, p.id), [], o.say);
  return <Explainable explanation={ex}><Amt n={p.amount} /></Explainable>;
}

/** `#/bulkexit/resettle/RS-0001`: one run, its lines, steps and file. */
export function RunPage(p: { o: Bulk; id: string }) {
  const { o } = p;
  const r = o.state.bulkExit.runs.find((x) => x.id === p.id);
  if (r === undefined) {
    return (
      <Page title={o.say("run.title", { id: p.id })}>
        <Card informational pad="md">
          <p className={s.note}>{o.say("run.notFound")}</p>
        </Card>
        <p><a href="#/bulkexit/resettle">{o.say("rs.title")}</a></p>
      </Page>
    );
  }
  const total = r.lines.reduce((n, l) => n + l.amount, 0);
  return (
    <Page title={o.say("run.title", { id: r.id })}>
      <p className={s.actions}>
        <Status state={runState(r)} say={o.say} />
        <NotPayroll say={o.say} />
      </p>
      <Steps o={o} r={r} />
      <Card container pad="none">
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr>
            <th scope="col">{o.say("col.person")}</th>
            <th scope="col" className={s.num}>{o.say("col.balance")}</th>
          </tr></thead>
          <tbody>
            {r.lines.map((l) => (
              <tr key={l.employeeId}>
                <td><a href={`#/people/${l.employeeId}`}>
                  {o.name(l.employeeId)}</a></td>
                <td className={s.num}><LineAmt o={o} id={l.employeeId}
                  amount={l.amount} /></td>
              </tr>))}
          </tbody>
          <tfoot><tr>
            <th scope="row">{o.say("run.total")}</th>
            <td className={s.num}><Amt n={total} /></td>
          </tr></tfoot>
        </table>
      </div>
      </Card>
      <Actions o={o} r={r} />
      <p className={s.actions}>
        <DownloadData source={() => [runSheet(r, o.name, o.say)]}
          filename={`resettlement-${r.id}`} />
        <a href="#/bulkexit/resettle">{o.say("rs.title")}</a>
      </p>
    </Page>
  );
}
