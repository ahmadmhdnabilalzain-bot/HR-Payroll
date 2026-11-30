import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import { daysOf, type Picture } from "./model";

/**
 * Days outside the UAE, from trips people declared themselves. It names
 * people, so only the office seats can download it. The limit and the
 * alert steps are the company's own settings; nothing is filed and the
 * file claims no rule. No amounts.
 */
export function residenceDoc(p: Picture, name: (id: string) => string,
  today: string): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  const x = p.setting;
  const src = x.demo ? "Demo setting" : "Set by your company";
  const word = (l: string, step: number | null): string =>
    l === "over" ? "At or over the limit" : l === "near"
      ? `Within ${String(step ?? 0)} days of the limit` : "Clear";
  return { kind: "report", landscape: true,
    title: "Days outside the UAE (declared trips)",
    subtitle: `Read to ${d(today)}`,
    meta: [["People with trips", p.rows.length],
      ["To look at", p.alerts], ["Trips declared", p.trips]],
    sections: [
      { heading: "The company's setting", table: {
        columns: ["Item", "Value", "Source"], rows: [
          ["Limit, days away", x.limit, src],
          ["Alert when days left is at or below", x.steps.join(", "), src],
          ["Days looked back", x.look, src],
          ["Leaving and return day both counted", x.edges ? "Yes" : "No",
            src]] } },
      { heading: "People", table: { columns: ["Person", "Days away",
        "Days left", "To look at"], rows: p.rows.map((r) => [
        name(r.personId), r.away, Math.max(r.left, 0),
        word(r.level, r.step)]) } },
      { heading: "Trips", table: { columns: ["Person", "Leaving",
        "Return", "Days inside the look-back"], rows: p.rows.flatMap((r) =>
        r.trips.map((t) => [name(r.personId), d(t.from),
          t.to === null ? "Still away" : d(t.to),
          daysOf(t, x, today)])) } },
      { heading: "About this file", paragraphs: [
        "Trips are those people declared themselves. No place, login or " +
          "device is read. The limit and the alert steps are set by your " +
          "company; your PRO confirms the rule. Nothing is filed and no " +
          "authority is claimed to accept anything."] }] };
}
