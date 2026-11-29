import type { ReactNode } from "react";
import { useDemo } from "../demo/state";
import { DownloadDoc } from "../ui/DownloadDoc";
import { Money } from "../ui/Money";
import { reportDoc } from "./docs";
import { reportRows } from "./figures";
import { buildView, type Scope } from "./model";
import { Frame } from "./parts";
import type { Where } from "./route";
import s from "./shifts.module.css";

function Block(p: { id: string; title: string; note: string;
  doc: ReactNode; children: ReactNode }) {
  return (
    <section className={s.section} aria-labelledby={p.id}>
      <div className={s.bar}>
        <h2 className={s.h2} id={p.id}>{p.title}</h2>{p.doc}
      </div>
      <p className={s.muted}>{p.note}</p>
      <div className={s.scroll} role="region" tabIndex={0}
        aria-label={`${p.title}, scrolls sideways`}>{p.children}</div>
    </section>
  );
}

/** Branch reports: cost against budget, overtime, coverage against cost. */
export function Reports(p: { where: Where; scope: Scope }) {
  const { data: d, state } = useDemo();
  const v = buildView(d, state.shifts);
  const r = reportRows(d, v);
  const ch = d.shifts.pay.change();
  const name = (id: string): string => d.shifts.branch(id).name;
  const money = (x: bigint) => <Money value={x as never} size="sm"
    tween={false} />;
  return (
    <Frame where={p.where} scope={p.scope} pick="none"
      title="Branch reports"
      lede={"Labour cost against budget, overtime by branch, and coverage " +
        "against cost. Each can be downloaded as PDF, CSV or Excel."}>
      <Block id="r-budget" title="Labour cost against budget"
        note={"October, with loans of staff split by days. Budgets are " +
          "samples set by the company."}
        doc={<DownloadDoc doc={() => reportDoc(d, v, "budget")}
          filename="labour-cost-against-budget.pdf" />}>
        <table className={s.grid}>
          <thead><tr><th scope="col">Branch</th><th scope="col"
            className={s.num}>Budget</th><th scope="col" className={s.num}>
            Labour cost</th><th scope="col" className={s.num}>Left</th>
          <th scope="col" className={s.num}>Used</th></tr></thead>
          <tbody>{r.budget.map((x) => (
            <tr key={x.id}><th scope="row">{x.name}</th>
              <td className={s.num}>{money(x.budget)}</td>
              <td className={s.num}>{money(x.cost)}</td>
              <td className={s.num}>{money(x.diff)}</td>
              <td className={s.num}>{x.used}%</td></tr>))}</tbody>
        </table>
      </Block>
      <Block id="r-ot" title="Overtime and premiums by branch"
        note={"Paid in October, and planned in the 8-week roster (the " +
          "engine prices it from the day sheet and the payslip)."}
        doc={<DownloadDoc doc={() => reportDoc(d, v, "overtime")}
          filename="overtime-by-branch.pdf" />}>
        <table className={s.grid}>
          <thead><tr><th scope="col">Branch</th><th scope="col"
            className={s.num}>Paid in October</th><th scope="col"
            className={s.num}>Planned in the roster</th><th scope="col"
            className={s.num}>Planned overtime, minutes</th><th scope="col"
            className={s.num}>Rest-day or holiday days</th></tr></thead>
          <tbody>{r.overtime.map((x) => (
            <tr key={x.id}><th scope="row">{x.name}</th>
              <td className={s.num}>{money(x.paid)}</td>
              <td className={s.num}>{money(x.planned)}</td>
              <td className={s.num}>{x.minutes}</td>
              <td className={s.num}>{x.restDays}</td></tr>))}</tbody>
        </table>
      </Block>
      <Block id="r-cov" title="Coverage against cost"
        note={"Rule hours are the hours a coverage rule applies to in the " +
          "8 weeks. Short hours are rule hours below the minimum."}
        doc={<DownloadDoc doc={() => reportDoc(d, v, "coverage")}
          filename="coverage-against-cost.pdf" />}>
        <table className={s.grid}>
          <thead><tr><th scope="col">Branch</th><th scope="col"
            className={s.num}>Rule hours</th><th scope="col" className={
            s.num}>Short</th><th scope="col" className={s.num}>Over</th>
          <th scope="col" className={s.num}>Covered</th><th scope="col"
            className={s.num}>Planned extra pay</th></tr></thead>
          <tbody>{r.coverage.map((x) => (
            <tr key={x.id}><th scope="row">{x.name}</th>
              <td className={s.num}>{x.hours} h</td>
              <td className={s.num}>{x.gap} h</td>
              <td className={s.num}>{x.over} h</td>
              <td className={s.num}>{x.pct}%</td>
              <td className={s.num}>{money(x.extra)}</td></tr>))}</tbody>
        </table>
      </Block>
      <Block id="r-chg" title="October against September"
        note="Net pay by branch. The branch changes add up to the company's."
        doc={null}>
        <table className={s.grid}>
          <thead><tr><th scope="col">Branch</th><th scope="col"
            className={s.num}>September</th><th scope="col" className={
            s.num}>October</th><th scope="col" className={s.num}>Change
          </th></tr></thead>
          <tbody>{ch.map((x) => (
            <tr key={x.branchId}><th scope="row">{name(x.branchId)}</th>
              <td className={s.num}>{money(x.netBefore)}</td>
              <td className={s.num}>{money(x.netNow)}</td>
              <td className={s.num}><Money value={x.change} size="sm"
                signed tween={false} /></td></tr>))}</tbody>
        </table>
      </Block>
    </Frame>
  );
}
