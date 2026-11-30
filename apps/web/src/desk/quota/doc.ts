import { fils } from "@payroll/engine";
import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import type { Picture } from "./model";
import type { Say } from "./words";

/**
 * The proposal as a file. Amount cells are `{ fils }`, so Hide amounts
 * and the IT rule mask them; the basis (days) is shown with each share.
 */
export function quotaDoc(p: Picture, say: Say, lang: "en" | "ar"): PdfDoc {
  const d = (iso: string): string => formatDate(iso, lang);
  return { kind: "report", landscape: true, title: say("doc.title"),
    subtitle: say("doc.sub", { from: d(p.period.from),
      to: d(p.period.to) }),
    meta: [[say("strip.capacity"), p.totalCapacity]],
    sections: [
      { heading: say("table.label"), table: {
        columns: [say("table.person"), say("table.work"),
          say("table.leave"), say("table.capacity"),
          say("table.proposed"), say("table.present"), say("table.diff")],
        rows: p.rows.map((r) => [r.name, r.workDays, r.leaveDays,
          r.capacity, { fils: r.share }, r.present === null
            ? say("table.entered") : { fils: r.present },
          r.diff === null ? "" : { fils: fils(r.diff) }]),
        total: p.target === null ? [] : [say("table.total"), "", "",
          p.totalCapacity, { fils: p.target }, "", ""],
        money: [4, 5, 6] } },
      { heading: say("doc.about"), paragraphs: [say("doc.aboutText")] }] };
}
