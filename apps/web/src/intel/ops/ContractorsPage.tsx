import { useState } from "react";
import type { Fils } from "@payroll/engine";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { mayAct } from "./access";
import { contractorRows, PROMPT_AT, type ContractorRow } from "./contractors";
import { addDaysIso } from "./source";
import { Basis, Page, Pill, Strip, useAct, useOps } from "./ui";
import s from "./ops.module.css";

/**
 * `#/intel/contractors`: signals to review in a contractor's
 * arrangement. It is a prompt for HR and legal, never a conclusion
 * about anyone's status. Amounts go through Money (Hide amounts masks
 * them); the IT manager has no access.
 */
export function ContractorsPage() {
  const c = useOps();
  const rows = contractorRows(c);
  return (
    <Page id="intel-ct" title="Contractor signals"
      lede="Signs in a contractor's arrangement that HR and legal may want to
        look at. These are facts from your own records, shown with where
        each came from. They are not a finding.">
      <Strip items={[["Contractors", rows.length],
        [`With ${String(PROMPT_AT)} or more signals`, rows.filter((r) =>
          r.prompt).length], ["Reviews booked", rows.filter((r) =>
          r.state === "booked").length]]} />
      <ul className={s.list} aria-label="Contractors">
        {rows.map((r) => <Row key={r.id} r={r} />)}
        {rows.length === 0 && <li className={s.muted}>No contractors.</li>}
      </ul>
      <Basis>Read from: the contractor records, invoices and clauses the
        company holds. Whether an arrangement is employment is a legal
        question this page does not answer; the UAE rules for it are marked
        "not found, needs reading" in the legal register (L15). Contractors
        are kept apart from the payroll roster and from headcount.</Basis>
    </Page>
  );
}

function Row(p: { r: ContractorRow }) {
  const c = useOps();
  const act = useAct();
  const r = p.r;
  const [reason, setReason] = useState("");
  const can = mayAct(c.viewer);
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>{r.name}</h2>
        <Pill strong={r.prompt}>{`${String(r.signals.length)} of ` +
          `${String(r.of)} signals`}</Pill>
      </div>
      <p className={s.meta}>{`${r.work}. Since ${r.startedOn} ` +
        `(${String(r.months)} months).`}</p>
      <ul>
        {r.signals.map((x) => (
          <li key={x.id}><strong>{x.label}.</strong>{" "}
            <span className={s.meta}>{x.basis}</span></li>))}
        {r.signals.length === 0 && (
          <li className={s.muted}>No signals found.</li>)}
      </ul>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">Invoices of {r.name}
          </caption>
          <thead><tr><th scope="col">Month</th>
            <th scope="col">Invoice</th></tr></thead>
          <tbody>
            {r.invoices.map((i) => (
              <tr key={i.month}><td>{i.month}</td>
                <td><Money value={i.amount as Fils} size="sm" /></td></tr>))}
          </tbody>
        </table>
      </div>
      {r.state === "booked" && (
        <p role="status">Review booked for HR and legal.</p>)}
      {r.state === "declined" && (
        <p className={s.meta}>Declined: {r.reason}</p>)}
      {r.state === "open" && r.signals.length > 0 && can && (
        <div className={s.form}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.book({ title: `Review the arrangement of ` +
              `${r.name}`, assigneeId: c.d.people.personas().hrId,
            dueDate: addDaysIso(c.asOf, 14), note: `${String(
              r.signals.length)} signals to review: ${r.signals.map((x) =>
              x.label).join("; ")}.` }, (taskId) => ({ kind: "ct-prompt",
              contractorId: r.id, taskId }), "Review booked as a task.")}>
            Prompt for review</button>
          <label className={s.field}><span>Reason, if you decline</span>
            <input className={s.input} value={reason}
              onChange={(e) => setReason(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={reason.trim() === ""} onClick={() => act.log({
              kind: "ct-decline", contractorId: r.id,
              reason: reason.trim() }, "Prompt declined.")}>Decline</button>
        </div>)}
    </li>
  );
}
