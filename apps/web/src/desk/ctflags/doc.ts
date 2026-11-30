import { formatDate } from "../../i18n/format";
import { accountOf } from "../../ledger/accounts";
import type { PdfDoc } from "../../pdf/types";
import { pctOf } from "./flags";
import type { Picture } from "./model";
import { sayIn } from "./words";

/**
 * The flags and the totals by rule. Amount cells are amounts, so Hide
 * amounts and the IT rule mask them in every file. Each flag is a
 * question for the finance team, not a finding.
 */
export function ctFlagsDoc(p: Picture, today: string,
  lang: "en" | "ar" = "en"): PdfDoc {
  const say = sayIn(lang);
  const d = (iso: string): string => formatDate(iso, lang);
  return { kind: "report", landscape: true, title: say("title"),
    subtitle: d(today),
    meta: [[say("strip.read"), p.read], [say("strip.flag"),
      p.rows.length], [say("strip.total"), { fils: p.total }]],
    sections: [
      { heading: say("by.title"), table: {
        columns: [say("by.rule"), say("by.lines"), say("by.amount"),
          say("by.part")],
        rows: p.byRule.map((t) => [say(`rule.${t.rule.id}.title`),
          t.lines, { fils: t.base }, { fils: t.disallowed }]) } },
      { heading: say("list.title"), table: {
        columns: ["Account", say("by.rule"), "Journal", "Date",
          say("by.amount"), say("by.part")],
        rows: p.rows.map((r) => [accountOf(r.flag.line.account)?.name ??
          r.flag.line.account, say(`rule.${r.flag.rule.id}.title`),
        r.flag.line.ref, d(r.flag.line.on), { fils: r.flag.line.amount },
        { fils: r.flag.disallowed }]) } },
      { heading: say("rules.title"), paragraphs: p.byRule.map((t) =>
        `${say(`rule.${t.rule.id}.title`)}: ${t.rule.article}, ` +
        `${t.rule.source.name}, ${t.rule.source.readOn}` +
        (t.rule.effect.kind === "share" ? `, ${pctOf(t.rule)}` : "")
      ).concat([say("basis")]) }] };
}
