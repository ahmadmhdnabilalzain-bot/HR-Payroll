import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import { tenthsText, type Picture } from "./model";
import type { Say } from "./words";

/**
 * The department figures and the payback estimates as a file. Amount
 * cells are `{ fils }`, so Hide amounts and the IT rule mask them.
 */
export function hiroiDoc(p: Picture, say: Say, lang: "en" | "ar"): PdfDoc {
  const gap = say("dept.notGiven");
  return { kind: "report", landscape: true, title: say("doc.title"),
    subtitle: say("doc.sub", { to: formatDate(p.to, lang) }),
    meta: [[say("strip.heads"), p.company.heads]],
    sections: [
      { heading: say("dept.label"), table: {
        columns: [say("dept.name"), say("dept.heads"),
          say("dept.monthly"), say("dept.costHead"),
          say("dept.revenue"), say("dept.revHead")],
        rows: p.depts.map((d) => [d.name, d.heads, { fils: d.monthly },
          d.costPerHead === null ? gap : { fils: d.costPerHead },
          d.revenue === null ? gap : { fils: d.revenue.fils },
          d.revenuePerHead === null ? gap : { fils: d.revenuePerHead }]),
        money: [2, 3, 4, 5] } },
      { heading: say("hire.title"), table: {
        columns: [say("hire.req"), say("dept.name"), say("hire.people"),
          say("hire.annual"), say("hire.payback")],
        rows: p.hires.map((h) => [h.title, h.deptName, h.people,
          { fils: h.annual }, h.tenths === null ? say(`hire.${h.why!}`)
            : `${say("hire.estimate")}: ${say("hire.months",
              { n: tenthsText(h.tenths) })}`]),
        money: [3] } },
      { heading: say("doc.about"), paragraphs: [say("doc.aboutText")] }] };
}
