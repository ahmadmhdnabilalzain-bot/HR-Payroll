import { useState } from "react";
import type { Fils } from "@payroll/engine";
import { item } from "../demo/shifts-state";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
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
  const { t } = useLocale();
  const { data: d } = useDemo();
  const rows = d.shifts.pay.file();
  const name = (id: string): string => d.shifts.people.find((x) =>
    x.id === id)?.name ?? id;
  const sum = (xs: typeof rows): Fils => xs.reduce((n, r) => n + r.net,
    0n) as Fils;
  const file = rows.filter((r) => r.inFile);
  const held = rows.filter((r) => !r.inFile);
  return (
    <Card as="section" labelledBy="split-h">
      <SectionHeader level={2} id="split-h" title={t("swShifts.ppSplitHead", {
        file: salaryFile() })} />
      <p className={s.muted}>{t("swShifts.ppSplitHelp", {
        bank: payrollBank() })}</p>
      {d.shifts.branches.map((br) => {
        const mine = rows.filter((r) => r.branchId === br.id);
        return (
          <Card key={br.id} variant="flat" pad="sm" container>
            <details>
              <summary><strong>{br.name}</strong>{t(
                "swShifts.ppSumInFile")} <Money
                value={sum(mine.filter((r) => r.inFile))} size="sm"
                tween={false} />{t("swShifts.ppSumHeld")} <Money value={sum(
                  mine.filter((r) => !r.inFile))} size="sm" tween={false} />
              </summary>
              <ul className={s.why}>
                {mine.map((r) => (
                  <li key={r.employeeId}>{name(r.employeeId)}: <Money
                    value={r.net} size="sm" tween={false} />,{" "}
                  {r.inFile ? t("swShifts.ppRowInFile")
                    : t("swShifts.ppRowHeld", { reason: r.reason ?? "" })}
                  </li>
                ))}
              </ul>
            </details>
          </Card>
        );
      })}
      <p>{t("swShifts.ppFileTotal", { file: SalaryFile() })} <Money
        value={sum(file)} size="sm" tween={false} />. {t(
          "swShifts.ppHeldOut")} <Money value={sum(held)} size="sm"
        tween={false} />.</p>
    </Card>
  );
}

/** Loans and transfers of staff: cost split by working days. */
export function Loans(p: { where: Where; scope: Scope }) {
  const { t } = useLocale();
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
    <Card as="section" labelledBy="loan-h">
      <SectionHeader level={2} id="loan-h" title={t("swShifts.ppLoansHead")} />
      <p className={s.muted}>{t("swShifts.ppLoansHelp")}</p>
      <div className={s.scroll}><table className={s.grid}>
        <caption className="visually-hidden">{t(
          "swShifts.ppLoansCaption")}</caption>
        <thead><tr><th scope="col">{t("swShifts.ppColBranch")}</th>
          <th scope="col" className={s.num}>{t("swShifts.ppColOwn")}</th>
          <th scope="col" className={s.num}>{t("swShifts.ppColOut")}</th>
          <th scope="col" className={s.num}>{t("swShifts.ppColIn")}</th>
          <th scope="col" className={s.num}>{t("swShifts.ppColCost")}</th>
        </tr></thead>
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
      <ul className={s.rows}>
        {v.loans.map((l) => (
          <li key={l.id}>
            <div className={s.itemHead}>
              <span><strong>{name(l.employeeId)}</strong>{t(
                "swShifts.ppLoanLine", {
                  from: d.shifts.branch(l.fromBranch).name,
                  to: d.shifts.branch(l.toBranch).name, start: l.from,
                  end: l.to, days: d.shifts.pay.loanDays(l) })}
                {" "}{l.note}</span>
              {mayAdd && (
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => act([{ k: "mark", f: "loanGone", v: l.id },
                    { k: "pull", f: "loans", id: l.id }], audit(
                    "pay.loan-removed", "{who} removed a loan of " +
                      `${name(l.employeeId)}.`, "branch-pay", "loans",
                    "Loans of staff"), "Loan removed.")}>{t(
                    "swShifts.ppRemove")}</button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {mayAdd && (
        <div className={s.form}>
          <label className={s.field}><span>{t("swShifts.ppFPerson")}</span>
            <select value={emp} onChange={(e) => setEmp(e.target.value)}>
              {d.shifts.people.map((x) => <option key={x.id} value={x.id}>
                {x.name}</option>)}</select></label>
          <label className={s.field}><span>{t("swShifts.ppFLentTo")}</span>
            <select value={to} onChange={(e) => setTo(e.target.value)}>
              {d.shifts.branches.filter((x) => x.id !== person.branchId)
                .map((x) => <option key={x.id} value={x.id}>{x.name}
                </option>)}</select></label>
          <label className={s.field}><span>{t("swShifts.ppFFrom")}</span><input
            type="date" value={from} onChange={(e) => setFrom(
              e.target.value)} />
          </label>
          <label className={s.field}><span>{t("swShifts.ppFTo")}</span><input
            type="date" value={until} onChange={(e) => setUntil(
              e.target.value)} />
          </label>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={until < from || to === person.branchId}
            onClick={add}>{t("swShifts.ppRecord")}</button>
        </div>
      )}
      <span hidden>{p.where.tab}</span>
    </Card>
  );
}
