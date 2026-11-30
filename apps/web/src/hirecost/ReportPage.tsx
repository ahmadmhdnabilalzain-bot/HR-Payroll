import { useState } from "react";
import { fils } from "@payroll/engine";
import { formatMonth } from "../i18n/format";
import h from "../people/hiring/hiring.module.css";
import { DownloadPdf, reportPdf } from "../pdf";
import { Money } from "../ui/Money";
import { Empty, PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { deptRows, monthRows, sampleRecords } from "./calc";
import { Explain, ExplainButton, Guard, SubNav, pct, Tag } from "./Bits";
import { sum } from "./model";
import { useHc } from "./use";
import s from "./hirecost.module.css";

/**
 * `#/hirecost/report`: cost per hire by department and by month, the
 * department rows beside the hiring budget (read, never changed). The
 * sample figures are a separate, marked set the viewer switches on.
 */
export function ReportPage() {
  const o = useHc();
  const { say, data, state, hc, lang } = o;
  const [sample, setSample] = useState(false);
  const [lines, setLines] = useState<string[] | null>(null);
  const recs = sample ? [...hc.records, ...sampleRecords(data, state)]
    : hc.records;
  const depts = deptRows(data, state, recs);
  const months = monthRows(data, state, recs);
  const total = sum(recs);
  const hires = depts.reduce((n, r) => n + r.hires, 0);
  const none = (n: number | null) => n === null
    ? <span className={s.notComputed}>{say("notComputed")}</span>
    : <Money value={fils(BigInt(n))} size="sm" />;
  const text = (n: number | null): string => n === null
    ? say("notComputed") : o.money(n);
  const doc = () => reportPdf({ title: say("pdfTitle"),
    period: `${say("repDept")}, ${o.day(data.hiring.asOf)}` + (sample
      ? `, ${say("pdfSampleOn")}` : ""),
    columns: [{ label: say("colDept") },
      { label: say("colTotal"), money: true },
      { label: say("colHires"), end: true },
      { label: say("colPerHire"), money: true },
      { label: say("colBudget"), money: true },
      { label: say("colShare"), end: true }],
    rows: depts.map((r) => [r.text, { fils: fils(BigInt(r.total)) },
      r.hires, r.perHire === null ? say("notComputed")
        : { fils: fils(BigInt(r.perHire)) }, { fils: fils(BigInt(
        r.budget)) }, r.shareBps === null ? say("notComputed")
        : pct(r.shareBps)]),
    total: [say("repTotal"), { fils: fils(BigInt(total)) }, hires, "", "",
      ""],
    note: say("repBudgetNote"), foot: say("pdfFoot") });
  const deptLines = (r: (typeof depts)[number]): string[] => [
    say("exDept", { dept: r.text, total: o.money(r.total),
      n: data.moves.requisitions().filter((x) => x.departmentId ===
        r.departmentId).length }),
    r.perHire === null ? say("exPerHireNone") : say("exPerHire", {
      total: o.money(r.total), n: r.hires }),
    r.budget <= 0 ? say("whyNoBudget") : say("exBudget",
      { budget: o.money(r.budget) }),
    ...(r.shareBps === null ? [] : [say("exShare",
      { pct: pct(r.shareBps) })]), say("exOwn")];
  return (
    <Guard>
      <div className={tp.page}>
        <PageHead title={say("repTitle")} lede={say("repLede")}
          actions={<DownloadPdf doc={doc} filename="cost-per-hire.pdf"
            onRun={() => o.run({ op: "export", sample },
              "pdfDone")} />} />
        <SubNav here="report" />
        <label className={s.check}>
          <input type="checkbox" checked={sample}
            onChange={(e) => setSample(e.target.checked)} />
          <span>{say("repSample")}</span>
        </label>
        <p className={h.quiet}>{say("repSampleNote")}</p>
        {sample && <p className={s.line}><Tag>{say("sampleTag")}</Tag></p>}
        {total === 0 && <Empty compact title={say("repNone")} />}
        <section className={s.block} aria-labelledby="rp-dept">
          <h2 id="rp-dept" className={h.section}>{say("repDept")}</h2>
          <div className={h.tableWrap}>
            <table className={h.table} data-report="dept">
              <caption className="visually-hidden">{say("repDept")}
              </caption>
              <thead><tr>
                <th scope="col">{say("colDept")}</th>
                <th scope="col" className={s.num}>{say("colTotal")}</th>
                <th scope="col" className={s.num}>{say("colHires")}</th>
                <th scope="col" className={s.num}>{say("colPerHire")}</th>
                <th scope="col" className={s.num}>{say("colBudget")}</th>
                <th scope="col" className={s.num}>{say("colShare")}</th>
              </tr></thead>
              <tbody>
                {depts.map((r) => (
                  <tr key={r.departmentId}>
                    <th scope="row">{r.text}</th>
                    <td className={s.num}>
                      <Money value={fils(BigInt(r.total))} size="sm" />
                      {" "}<ExplainButton label={r.text}
                        onOpen={() => setLines(deptLines(r))} /></td>
                    <td className={s.num}>{r.hires}</td>
                    <td className={s.num}>{none(r.perHire)}</td>
                    <td className={s.num}>
                      <Money value={fils(BigInt(r.budget))} size="sm" />
                    </td>
                    <td className={s.num}>{r.shareBps === null
                      ? <span className={s.notComputed}>
                        {say("notComputed")}</span> : pct(r.shareBps)}
                    </td>
                  </tr>))}
              </tbody>
            </table>
          </div>
          <p className={h.quiet}>{say("repBudgetNote")}</p>
        </section>
        <section className={s.block} aria-labelledby="rp-month">
          <h2 id="rp-month" className={h.section}>{say("repMonth")}</h2>
          <div className={h.tableWrap}>
            <table className={h.table} data-report="month">
              <caption className="visually-hidden">{say("repMonth")}
              </caption>
              <thead><tr>
                <th scope="col">{say("colMonth")}</th>
                <th scope="col" className={s.num}>{say("colTotal")}</th>
                <th scope="col" className={s.num}>{say("colHires")}</th>
                <th scope="col" className={s.num}>{say("colPerHire")}</th>
              </tr></thead>
              <tbody>
                {months.map((r) => (
                  <tr key={r.month}>
                    <th scope="row">{formatMonth(r.month, lang)}</th>
                    <td className={s.num}>
                      <Money value={fils(BigInt(r.total))} size="sm" />
                      {" "}<ExplainButton label={formatMonth(r.month,
                        lang)} onOpen={() => setLines([say("exMonth", {
                        month: formatMonth(r.month, lang),
                        total: text(r.total), n: r.hires }),
                      r.perHire === null ? say("exPerHireNone")
                        : say("exPerHire", { total: text(r.total),
                          n: r.hires }), say("exOwn")])} /></td>
                    <td className={s.num}>{r.hires}</td>
                    <td className={s.num}>{none(r.perHire)}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>
        </section>
        <Explain open={lines !== null} onClose={() => setLines(null)}
          title={say("exTitle")} lines={lines ?? []} />
      </div>
    </Guard>
  );
}
