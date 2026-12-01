import { hrefOf } from "../../demo/route";
import { maskIbanTail } from "../../demo/data/governance";
import { useDemo } from "../../demo/state";
import { useRunDetail } from "../../demo/useRunDetail";
import { ExplainLink } from "../../components/explain";
import { world } from "../../payables/world";
import { salaryChannel } from "../../payrun/flow/demo";
import { useRunFlow } from "../../payrun/flow/useRunFlow";
import { Money } from "../../ui/Money";
import { RowLink } from "../../ui/RowLink";
import b from "../../ui/button.module.css";
import s from "../../payables/payables.module.css";
import { batchSent, runChannel, salarySent, sentBatch,
  type ChanReport, type NamedLine } from "../match";
import { directOn, mayUse, sendOf } from "../state";
import { useWords } from "../words";
import { returnedRows, rowsOf, stageOf, totalExplain, totalsOf,
  type Stage, type StatusRow } from "./model";

/**
 * `#/bankchan/status`: each batch sent to the Demo connector, its
 * stage, its counts and amounts, and a row per line that links to the
 * employee's record (salary) or the batch (supplier). Behind the
 * company setting "Direct bank payment", off by default. Returned
 * salary lines are open in the existing rectification list; a returned
 * supplier line stays here for review. Nothing here is a bank result.
 */
interface Shown {
  key: string;
  title: string;
  stage: Stage;
  report: ChanReport | null;
  rows: StatusRow[];
  salary: boolean;
  href: (r: StatusRow) => string;
}

export function StatusPage() {
  const say = useWords();
  const { state, data, dispatch } = useDemo();
  const api = useRunFlow();
  const file = useRunDetail().file;
  const on = directOn(state.bankChan);
  const asOf = data.payCalendar().asOf;
  const w = world(state.payables);
  const f = api.v.flow;
  if (!mayUse(state)) return null;

  const personHref = (name: string): string => {
    const e = data.employees().find((x) => x.name.en === name);
    return e === undefined ? hrefOf("pay-run", "pay")
      : hrefOf("people", e.id);
  };
  const shown: Shown[] = [];
  const d = f.submit?.demo;
  if (f.file !== null && d?.layout !== undefined) {
    const sent: NamedLine[] = salarySent(file.records);
    const read = f.result !== null;
    const report = salaryChannel(file.records, d, asOf);
    const shownReport = read ? report : null;
    shown.push({ key: "salary", title: say("stat.salary",
      { name: f.file.name }), stage: stageOf(true, read, shownReport),
    report: shownReport, rows: rowsOf(sent, shownReport), salary: true,
    href: (r) => r.line === null ? hrefOf("pay-run", "pay")
      : personHref(r.name) });
  }
  for (const x of w.batches) {
    const sd = sendOf(state.bankChan, x.id);
    if (sd === undefined) continue;
    const sent = batchSent(w, x);
    const report = runChannel(sent, sentBatch("supplier", x.ref, sd.layout,
      sent), asOf, sd.rule);
    const read = sd.read !== null;
    const shownReport = read ? report : null;
    shown.push({ key: x.id, title: say("sup.batch", { ref: x.ref }),
      stage: stageOf(true, read, shownReport), report: shownReport,
      rows: rowsOf(sent, shownReport), salary: false,
      href: () => hrefOf("bankchan", "supplier", x.id) });
  }

  return (
    <>
      <p className={s.muted}>{say("stat.intro")}</p>
      <p role="status">{say(on ? "stat.on" : "stat.off")}</p>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => dispatch({ type: "bc-direct", value: !on,
            by: api.v.me, on: api.stamp() })}>
          {say(on ? "stat.turnOff" : "stat.turnOn")}</button></div>
      {on && shown.length === 0 && <p className={s.muted}>
        {say("stat.none")}</p>}
      {on && shown.map((x) => {
        const t = totalsOf(x.rows);
        const c = x.report?.report.counts;
        const back = returnedRows(x.rows);
        return (
          <section key={x.key} aria-label={x.title} className={s.form}>
            <h2 className={s.h2}>{x.title}</h2>
            <p role="status"><strong>{say(`stat.stage.${x.stage}`)}
            </strong></p>
            <p className={s.muted}>{say("stat.counts", {
              matched: c?.matched ?? 0, returned: (c?.rejected ?? 0) +
                (c?.missing ?? 0), review: c?.unexpected ?? 0 })}</p>
            <ul className={s.where}>
              <li><strong>{say("stat.sent")}</strong>{" "}
                <Money value={t.sent} size="sm" />{" "}
                <ExplainLink explanation={totalExplain(x.title, t, say,
                  x.key)}>{say("stat.why.title")}</ExplainLink></li>
              <li><strong>{say("stat.matchedAmt")}</strong>{" "}
                <Money value={t.matched} size="sm" /></li>
              <li><strong>{say("stat.returnedAmt")}</strong>{" "}
                <Money value={t.returned} size="sm" /></li>
              <li><strong>{say("stat.reviewAmt")}</strong>{" "}
                <Money value={t.review} size="sm" /></li>
            </ul>
            <p className={s.muted}>{say("stat.sumNote")}</p>
            <ul className={s.rows}>{x.rows.map((r) => (
              <li key={r.key}>
                <RowLink href={x.href(r)} className={s.row}>
                  <span className={s.rowMain}><strong>{r.line === null
                    ? "" : `${r.line}. `}{r.name}</strong>
                  <span className={s.muted} dir="ltr">{r.account === ""
                    ? "" : maskIbanTail(r.account)}</span></span>
                  <span className={s.num}><Money value={r.fils}
                    size="sm" /></span>
                  <span>{say(`st.${r.state}`)}</span>
                </RowLink></li>))}</ul>
            {back.length > 0 && x.salary && (
              <p role="status">{say("rect.open", { n: back.length })}{" "}
                <a href={hrefOf("otherpay", "new")}>{say("rect.go")}</a></p>)}
            {back.length > 0 && !x.salary && (
              <p className={s.note}>{say("stat.supplierReturn")}</p>)}
          </section>);
      })}
    </>
  );
}
