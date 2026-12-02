import { hrefOf } from "../../demo/route";
import { maskIbanTail } from "../../demo/data/governance";
import { useDemo } from "../../demo/state";
import { useRunDetail } from "../../demo/useRunDetail";
import { ExplainLink } from "../../components/explain";
import { world } from "../../payables/world";
import { salaryChannel } from "../../payrun/flow/demo";
import { useRunFlow } from "../../payrun/flow/useRunFlow";
import { Card, SectionHeader, StatTile, StatusChip } from "../../ui/kit";
import { Money } from "../../ui/Money";
import { RowLink } from "../../ui/RowLink";
import b from "../../ui/button.module.css";
import { batchSent, runChannel, salarySent, sentBatch,
  type ChanReport, type NamedLine } from "../match";
import { directOn, mayUse, sendOf } from "../state";
import { lineTone, stageTone } from "../tones";
import m from "../bankchan.module.css";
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
      <p className={m.muted}>{say("stat.intro")}</p>
      <Card pad="md" container>
        <div className={m.stack}>
          <p role="status">{say(on ? "stat.on" : "stat.off")}</p>
          <div className={m.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => dispatch({ type: "bc-direct", value: !on,
                by: api.v.me, on: api.stamp() })}>
              {say(on ? "stat.turnOff" : "stat.turnOn")}</button></div>
        </div>
      </Card>
      {on && shown.length === 0 && <p className={m.muted}>
        {say("stat.none")}</p>}
      {on && shown.map((x) => {
        const t = totalsOf(x.rows);
        const c = x.report?.report.counts;
        const back = returnedRows(x.rows);
        return (
          <Card as="section" key={x.key} ariaLabel={x.title} pad="md"
            container>
            <div className={m.stack}>
              <SectionHeader level={2} title={x.title} />
              <p role="status"><StatusChip tone={stageTone(x.stage)}>
                {say(`stat.stage.${x.stage}`)}</StatusChip></p>
              <p className={m.muted}>{say("stat.counts", {
                matched: c?.matched ?? 0, returned: (c?.rejected ?? 0) +
                  (c?.missing ?? 0), review: c?.unexpected ?? 0 })}</p>
              <div className={m.tiles}>
                <StatTile flat label={say("stat.sent")}
                  value={<Money value={t.sent} size="lg" />} />
                <StatTile flat label={say("stat.matchedAmt")}
                  value={<Money value={t.matched} size="lg" />} />
                <StatTile flat label={say("stat.returnedAmt")}
                  value={<Money value={t.returned} size="lg" />} />
                <StatTile flat label={say("stat.reviewAmt")}
                  value={<Money value={t.review} size="lg" />} />
              </div>
              <p><ExplainLink explanation={totalExplain(x.title, t, say,
                x.key)}>{say("stat.why.title")}</ExplainLink></p>
              <p className={m.muted}>{say("stat.sumNote")}</p>
              <ul className={m.rows}>{x.rows.map((r) => (
                <li key={r.key}>
                  <RowLink href={x.href(r)} className={m.row}>
                    <span className={m.rowMain}><strong>{r.line === null
                      ? "" : `${r.line}. `}{r.name}</strong>
                    <span className={m.muted} dir="ltr">{r.account === ""
                      ? "" : maskIbanTail(r.account)}</span></span>
                    <span className={m.num}><Money value={r.fils}
                      size="sm" /></span>
                    <StatusChip tone={lineTone(r.state)} quiet>
                      {say(`st.${r.state}`)}</StatusChip>
                  </RowLink></li>))}</ul>
              {back.length > 0 && x.salary && (
                <p role="status">{say("rect.open", { n: back.length })}{" "}
                  <a href={hrefOf("otherpay", "new")}>{say("rect.go")}</a></p>)}
              {back.length > 0 && !x.salary && (
                <p className={m.note}>{say("stat.supplierReturn")}</p>)}
            </div>
          </Card>);
      })}
    </>
  );
}
