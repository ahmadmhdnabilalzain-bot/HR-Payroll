import type { PdfCell, PdfSection } from "../pdf/types";
import { marksOf } from "./Fig";
import type { Cell, Model } from "./position";
import type { Say, WordKey } from "./words";

/**
 * The rule view as document sections: the same rows as the screen,
 * each with its status, tier and lawyer flag as text, so a file never
 * shows a figure the screen would show without its source mark.
 */
const ST: Record<string, WordKey> = { official: "st.official",
  "single-source": "st.single-source", convention: "st.convention",
  unsourced: "st.unsourced" };

export function flagText(c: Cell, say: Say): string {
  if (c.keys === null) return say("fig.count");
  if (c.keys.length === 0) return "";
  const m = marksOf(c.keys);
  const tier = m.tier === null ? "" : `, ${say("flag.tier", { n: m.tier })}`;
  const lawyer = m.lawyer ? `, ${say("flag.lawyer")}` : "";
  return `${say(ST[m.status] ?? "st.unsourced")}${tier}${lawyer}`;
}

/** Sections for a PDF, CSV or Excel file of the rule view. */
export function modelSections(m: Model, say: Say): PdfSection[] {
  const rows = (items: { label: string; cell: Cell }[]): PdfCell[][] =>
    items.map((r) => [r.label, r.cell.value, flagText(r.cell, say)]);
  const cols = [say("col.row"), say("rules.value"), say("rules.status")];
  const out: PdfSection[] = [{ heading: say("pos.title"),
    paragraphs: [m.headline === null ? say("pos.lede")
      : `${m.headline.value} (${flagText(m.headline, say)})`] }];
  if (m.rows.length > 0) out.push({ table: { columns: cols,
    rows: rows(m.rows) } });
  if (m.compare.length > 0) {
    out.push({ table: { columns: [say("col.row"),
      `${say("col.plain")}: ${say("rules.value")}`,
      `${say("col.plain")}: ${say("rules.status")}`,
      `${say("col.strict")}: ${say("rules.value")}`,
      `${say("col.strict")}: ${say("rules.status")}`],
    rows: m.compare.map((c): PdfCell[] => [c.label, c.plain.value,
      flagText(c.plain, say), c.strict.value, flagText(c.strict, say)]) } });
  }
  if (m.mid.length > 0) out.push({ heading: say("mid.title"),
    table: { columns: cols, rows: rows(m.mid) } });
  const notes = m.warnings.map((w) => `${w.text} (${flagText(
    { value: "", keys: w.keys }, say)})`);
  if (notes.length > 0) out.push({ paragraphs: notes });
  return out;
}
