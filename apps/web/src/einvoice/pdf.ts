import { fils } from "@payroll/engine";
import type { PdfDoc } from "../pdf";
import { HONEST, say as sayIn, type WordKey } from "./words";
import { fixText } from "./fix";
import { valueText } from "./explain";
import type { DateRow } from "./readiness";
import type { EinvApi } from "./useEinv";

/**
 * The readiness report as a PDF on the letterhead, in the language the
 * person reads. It holds counts, dates with their status and source,
 * and what to fix: no amount of any invoice, so nothing in it can show
 * pay. The threshold alone is an amount and is masked with the rest.
 */
export function readinessPdf(api: EinvApi, rows: readonly DateRow[])
  : PdfDoc {
  const { lang, checked, today, say } = api;
  const w = (k: WordKey, v: Record<string, string | number> = {}): string =>
    sayIn(lang, k, v);
  const num = (id: string): string => {
    const d = checked.docs.find((x) => x.id === id);
    return d === undefined || d.number === "" ? w("i.missing") : d.number;
  };
  const failing = checked.docs.length - checked.clean;
  const threshold = rows.find((r) => r.key === "largeRevenueThresholdFils");
  const dated = rows.filter((r) => r !== threshold);
  return {
    kind: "report", lang, title: w("p.title"),
    subtitle: w("p.subtitle", { date: api.day(today) }),
    meta: [[w("r.invoices"), checked.docs.length]],
    sections: [
      { kvs: [[w("r.invoices"), checked.docs.length],
        [w("r.clean"), checked.clean], [w("r.failing"), failing],
        ...(threshold !== undefined && typeof threshold.value === "number"
          ? [[w("d.largeRevenueThresholdFils"),
            { fils: fils(BigInt(threshold.value)) }] as [string,
            { fils: ReturnType<typeof fils> }]] : [])],
      paragraphs: [HONEST[lang === "ar" ? 1 : 0]] },
      { heading: w("p.checksHead"), table: { columns: [w("r.col.check"),
        w("r.col.passed"), w("r.col.failing")],
      rows: checked.rows.map((r) => [w(`c.${r.check}` as WordKey),
        `${r.passed} / ${r.total}`, r.failing]) } },
      { heading: w("p.datesHead"), table: { columns: [w("r.col.rule"),
        w("r.col.value"), w("r.col.status"), w("p.col.source")],
      rows: dated.map((r) => [w(`d.${r.key}` as WordKey),
        valueText(r, api.day, say), w(`st.${r.status}` as WordKey),
        r.note ?? w("r.notComputed")]) } },
      checked.findings.length === 0
        ? { heading: w("p.fixHead"), paragraphs: [w("p.fixNone")] }
        : { heading: w("p.fixHead"), table: { columns: [w("k.col.invoice"),
          w("k.col.check"), w("k.col.fix")],
        rows: checked.findings.map((f) => [num(f.docId),
          w(`c.${f.check}` as WordKey), fixText(say, f)]) } },
      { paragraphs: [w("p.sampleNote")] },
    ],
  };
}
