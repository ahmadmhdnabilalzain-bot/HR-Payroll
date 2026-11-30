import type { PdfDoc } from "../../pdf/types";
import { DAYS, shownTeams, type Picture } from "./model";

const DAY = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const AR_DAY = ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
const one = (tenths: number): string => (tenths / 10).toFixed(1);

/**
 * Desks needed from declared office days, and the proposal. The saving
 * in money is a cell that follows Hide amounts, and appears only when
 * the company has set a desk cost. No person is listed.
 */
export function spaceDoc(p: Picture, lang: "en" | "ar"): PdfDoc {
  const co = p.company;
  const days = lang === "ar" ? AR_DAY : DAY;
  return { kind: "report", landscape: true,
    title: "Office space: desks needed from declared office days",
    subtitle: "A proposal, from declared days only",
    meta: [["Desks", co.desks], ["Peak needed", co.peak],
      ["Desks the proposal frees", co.saving],
      ["Saving each month", p.costSaving === null ? "Not computed"
        : { fils: p.costSaving }]],
    sections: [
      { heading: "Desks needed by weekday", table: {
        columns: ["Day", "Desks needed", "Desks"],
        rows: DAYS.map((d) => [days[d]!, co.need[d]!, co.desks]) } },
      { heading: "By team", table: {
        columns: ["Team", "Site", "People", ...days],
        rows: shownTeams(p).map((t) => [t.name[lang], t.site,
          t.headcount, ...DAYS.map((d) => t.need[d]!)]) } },
      { heading: "Proposal", table: {
        columns: ["Site", "Desks now", "Peak needed", "Desks kept",
          "Desks freed", "People per desk"],
        rows: [...p.sites.map((x) => [x.site, x.desks, x.peak, x.proposed,
          x.saving, one(x.shareTenths)]), ["Whole company", co.desks,
          co.peak, co.proposed, co.saving, one(co.shareTenths)]] } },
      { heading: "About this list", paragraphs: [
        "Read from desks per zone, declared work-from-home days (else " +
          "the office days your company entered) and headcount. No " +
          "Wi-Fi, badge or location data is used and no one is " +
          "monitored. This is a proposal; nothing is applied."] }] };
}
