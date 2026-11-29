import { useState } from "react";
import type { Fils } from "@payroll/engine";
import { item } from "../demo/shifts-state";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { useShiftsAct } from "./act";
import { buildView, type Scope } from "./model";
import { audit, Ids } from "./ops";
import type { Where } from "./route";
import s from "./shifts.module.css";
import { payrollBank, SalaryFile, salaryFile } from "../tenant/say";

/** The one salary file, person by person, under the branch it is from. */
export function FileSplit() {
  const { data: d } = useDemo();
  const rows = d.shifts.pay.file();
  const name = (id: string): string => d.shifts.people.find((x) =>
    x.id === id)?.name ?? id;
  const sum = (xs: typeof rows): Fils => xs.reduce((n, r) => n + r.net,
    0n) as Fils;
  const file = rows.filter((r) => r.inFile);
  const held = rows.filter((r) => !r.inFile);
  return (
    <section className={s.section} aria-labelledby="split-h">
      <h2 className={s.h2} id="split-h">The {salaryFile()}, by branch</h2>
      <p className={s.muted}>One file goes to {payrollBank()}. Here is who
        is in it, under the branch they belong to. The branch totals add up
        to the file total, and the people held out add up to the held
        amount.</p>
      {d.shifts.branches.map((br) => {
        const mine = rows.filter((r) => r.branchId === br.id);
        return (
          <details key={br.id} className={s.panel}>
            <summary><strong>{br.name}</strong>: in the file <Money
              value={sum(mine.filter((r) => r.inFile))} size="sm"
              tween={false} />, held <Money value={sum(mine.filter((r) =>
              !r.inFile))} size="sm" tween={false} />
            </summary>
            <ul className={s.why}>
              {mine.map((r) => (
                <li key={r.employeeId}>{name(r.employeeId)}: <Money
                  value={r.net} size="sm" tween={false} />,{" "}
                {r.inFile ? "in the file" : `held out, ${r.reason ?? ""}`}
                </li>
              ))}
            </ul>
          </details>
        );
      })}
      <p>{SalaryFile()} total <Money value={sum(file)} size="sm"
        tween={false} />. Held out <Money value={sum(held)} size="sm"
        tween={false} />.</p>
    </section>
  );
}

/** Loans and transfers of staff: cost split by working days. */
export function Loans(p: { where: Where; scope: Scope }) {
  const { data: d, state } = useDemo();
  const v = buildView(d, state.shifts);
  const act = useShiftsAct();
  const me = personFor(d, state.role);
  const alloc = d.shifts.pay.allocate(v.loans);
  const name = (id: string): string => d.shifts.people.find((x) =>
    x.id === id)?.name ?? id;
  const [emp, setEmp] = useState("emp-017");
  const [to, setTo] = useState("kha");
  const [from, setFrom] = useState("2026-10-19");
  const [until, setUntil] = useState("2026-10-23");
  const person = d.shifts.people.find((x) => x.id === emp)!;
  const mayAdd = state.role === "hr" && !state.readOnly;
  const add = (): void => {
    const ids = new Ids(state.shifts.nextN);
    act([{ k: "push", f: "loans", v: item({ id: ids.take("ln"),
      employeeId: emp, fromBranch: person.branchId, toBranch: to, from,
      to: until, note: "Loan of staff.", by: me, on: d.shifts.asOf }) },
    ids.op()], audit("pay.loan-made", `{who} lent ${person.name} to ` +
      `${d.shifts.branch(to).name} from ${from} to ${until}. Cost is ` +
      "split by working days.", "branch-pay", "loans", "Loans of staff"),
    "Loan recorded. The cost is split by days.");
  };
  return (
    <section className={s.section} aria-labelledby="loan-h">
      <h2 className={s.h2} id="loan-h">Loans and transfers of staff</h2>
      <p className={s.muted}>A person lent to another branch is still paid
        by their home branch; the cost is shared by working days in the
        month. Pay does not change.</p>
      <div className={s.scroll}><table className={s.grid}>
        <caption className="visually-hidden">Labour cost by branch, October,
          with loans split by days</caption>
        <thead><tr><th scope="col">Branch</th><th scope="col" className={
          s.num}>Own people</th><th scope="col" className={s.num}>Lent out
        </th><th scope="col" className={s.num}>Lent in</th><th scope="col"
          className={s.num}>Labour cost</th></tr></thead>
        <tbody>{alloc.map((a) => (
          <tr key={a.branchId}><th scope="row">{d.shifts.branch(a.branchId)
            .name}</th>
          <td className={s.num}><Money value={a.home} size="sm"
            tween={false} /></td>
          <td className={s.num}><Money value={a.loanedOut} size="sm"
            tween={false} /></td>
          <td className={s.num}><Money value={a.loanedIn} size="sm"
            tween={false} /></td>
          <td className={s.num}><Money value={a.cost} size="sm"
            tween={false} /></td></tr>))}</tbody>
      </table></div>
      <ul className={s.list}>
        {v.loans.map((l) => (
          <li key={l.id} className={s.item}>
            <div className={s.itemHead}>
              <span><strong>{name(l.employeeId)}</strong>:
                {" "}{d.shifts.branch(l.fromBranch).name} to
                {" "}{d.shifts.branch(l.toBranch).name}, {l.from} to {l.to},
                {" "}{d.shifts.pay.loanDays(l)} working days in October.
                {" "}{l.note}</span>
              {mayAdd && (
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => act([{ k: "mark", f: "loanGone", v: l.id },
                    { k: "pull", f: "loans", id: l.id }], audit(
                    "pay.loan-removed", "{who} removed a loan of " +
                      `${name(l.employeeId)}.`, "branch-pay", "loans",
                    "Loans of staff"), "Loan removed.")}>Remove</button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {mayAdd && (
        <div className={s.form}>
          <label className={s.field}><span>Person</span>
            <select value={emp} onChange={(e) => setEmp(e.target.value)}>
              {d.shifts.people.map((x) => <option key={x.id} value={x.id}>
                {x.name}</option>)}</select></label>
          <label className={s.field}><span>Lent to</span>
            <select value={to} onChange={(e) => setTo(e.target.value)}>
              {d.shifts.branches.filter((x) => x.id !== person.branchId)
                .map((x) => <option key={x.id} value={x.id}>{x.name}
                </option>)}</select></label>
          <label className={s.field}><span>From</span><input type="date"
            value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className={s.field}><span>To</span><input type="date"
            value={until} onChange={(e) => setUntil(e.target.value)} />
          </label>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={until < from || to === person.branchId}
            onClick={add}>Record the loan</button>
        </div>
      )}
      <span hidden>{p.where.tab}</span>
    </section>
  );
}
