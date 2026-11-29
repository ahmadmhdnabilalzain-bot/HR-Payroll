import type { ReactNode } from "react";
import { useDensity } from "../prefs/useDensity";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import s from "./grid.module.css";

/** The switch into (and back out of) the spreadsheet view. */
export function SheetToggle(p: { on: boolean; onChange(on: boolean): void }) {
  return (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      aria-pressed={p.on} data-testid="sheet-toggle"
      onClick={() => p.onChange(!p.on)}>
      {p.on ? "List view" : "Spreadsheet view"}</button>
  );
}

/** "Compact rows": the density switch, in words, for the sheet's bar. */
export function DensityButton() {
  const { density, toggle } = useDensity();
  return (
    <button type="button" className={`${b.btn} ${b.quiet}`}
      aria-pressed={density === "compact"} onClick={toggle}>
      Compact rows</button>
  );
}

/** A spreadsheet view as a whole page: title, the way back, the grid. */
export function SheetPage(p: { title: string; lede: string;
  back: ReactNode; children: ReactNode }) {
  return (
    <div className={s.page}>
      <PageHead title={p.title} lede={p.lede} actions={p.back} />
      {p.children}
    </div>
  );
}
