import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import { shortRuns, type Forecast } from "./model";
import type { Say } from "./words";

/**
 * The forecast as a file. Amount cells are amounts, so Hide amounts and
 * the IT rule mask them in every file. A date that may fall short is a
 * prompt to look, not a finding.
 */
export function cashflowDoc(f: Forecast, say: Say, lang: "en" | "ar")
  : PdfDoc {
  const d = (iso: string): string => formatDate(iso, lang);
  return { kind: "report", landscape: true, lang,
    title: say("doc.title"), subtitle: say("doc.sub", { date: d(f.asOf) }),
    meta: [[say("balanceLine", { date: d(f.balanceAsOf) }),
      { fils: f.balance }], [say("marginLine"), { fils: f.margin }]],
    sections: [
      { heading: say("title"), table: { columns: [say("doc.col.date"),
        say("doc.col.need"), say("doc.col.before"),
        say("doc.col.receipts"), say("doc.col.cover"),
        say("doc.col.state")], rows: f.runs.map((r) => [d(r.date),
        { fils: r.need }, { fils: r.before }, { fils: r.receiptsTotal },
        { fils: r.cover }, say(r.state === "short" ? "pillShort"
          : "pillOk")]) } },
      { heading: say("doc.about"), paragraphs: [say("scope"),
        say("basis"), say("stateShort", { n: shortRuns(f).length })] }] };
}
