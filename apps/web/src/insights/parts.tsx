import type { ReactNode } from "react";
import { Explainable, type Explanation } from "../components/explain";
import { useDemo } from "../demo/state";
import { downloadText } from "../lib/download";
import { csvOfSheets, sheetsFor } from "../lib/exportData";
import { DownloadPdf, pdfName } from "../pdf";
import type { PdfDoc } from "../pdf/types";
import b from "../ui/button.module.css";
import { Empty } from "../ui/templates";
import { hrefOf } from "../demo/route";
import type { Loaded } from "./data";
import type { DataKind } from "./model";
import type { InsightsApi } from "./useInsights";
import s from "./insights.module.css";
import l from "../ledger/ledger.module.css";

/** A headline figure: the figure is the button that opens its working. */
export function Kpi(p: { label: string; value: ReactNode;
  why: Explanation | undefined }) {
  return (
    <div className={s["kpi"]}>
      <span className={s["kpiLabel"]}>{p.label}</span>
      <span className={s["kpiValue"]}>
        <Explainable explanation={p.why} className={s["explainBtn"]}>
          {p.value}
        </Explainable>
      </span>
    </div>
  );
}

/** A figure inside a table cell, opening its working. */
export function Cell(p: { why: Explanation | undefined;
  children: ReactNode }) {
  return <Explainable explanation={p.why} className={s["explainBtn"]}>
    {p.children}</Explainable>;
}

/** The rule, the demo label when it is demo, and the source line. */
export function SourceLine(p: { api: InsightsApi; data: Loaded<unknown> |
  null; from: string; to: string }) {
  const { say } = p.api;
  const d = p.data;
  return (
    <>
      <p className={l["note"]}>{say("r.rule")}</p>
      {d !== null && d.origin === "demo" && (
        <p className={s["badge"]} role="note">{say("r.demo")}</p>)}
      {d !== null && (
        <p className={l["note"]}>{say("r.source", {
          source: d.origin === "demo" ? say("r.src.demo")
            : say("r.src.csv", { label: d.label }),
          owner: d.owner, rows: d.rows.length, from: p.from,
          to: p.to })}</p>)}
    </>
  );
}

/** What a dashboard shows before there is any data. */
export function NoData(p: { api: InsightsApi }) {
  const { say } = p.api;
  return (
    <section className={l["card"]}>
      <Empty compact title={say("r.none")} action={(
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("insights", "import")}>
          {say("r.goImport")}</a>)} />
    </section>
  );
}

/**
 * The report downloads: PDF and CSV from the same document. Each press
 * writes an audit line; a viewer who may not act (a read-only seat) gets
 * no buttons. Hide amounts masks the spend column in both files.
 */
export function ReportButtons(p: { api: InsightsApi; data: DataKind;
  doc: () => PdfDoc }) {
  const { state } = useDemo();
  const { say, add, canAct } = p.api;
  if (!canAct) return null;
  const csv = (): void => {
    const doc = p.doc();
    add({ kind: "report", data: p.data, format: "csv" });
    downloadText(pdfName(doc).replace(/\.pdf$/, ".csv"),
      csvOfSheets(sheetsFor(doc, state)), "text/csv;charset=utf-8");
  };
  return (
    <span className={l["acts"]}>
      <DownloadPdf doc={p.doc} label={say("d.pdf")} menu={false}
        onRun={() => { add({ kind: "report", data: p.data,
          format: "pdf" }); }} />
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={csv}>{say("d.csv")}</button>
    </span>
  );
}
