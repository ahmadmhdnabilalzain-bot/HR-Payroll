import type { ReactNode } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { buttonClass } from "../Button";
import { EmptyArt, type EmptyArtName } from "../kit/EmptyArt";
import s from "./templates.module.css";

/**
 * The designed empty state (24cq): a kicker, one sentence of title, one
 * line of why, and at most one action, on the hairline rule. Every list,
 * table and section that can have nothing to show uses this, never a
 * bare "No ... yet" line.
 *
 * - `filtered`: rows exist but the search or filter hides them; the one
 *   action is "Clear all" (`onClear`).
 * - `sampleImport`: adds a second, quiet action that fills the screen
 *   with labelled fictional sample rows (the caller removes them).
 * - `compact`: inside a section or a panel, so it takes its own height,
 *   not the five-row footprint of a full list.
 * - `art`: a small line drawing (ui/kit/EmptyArt) above the kicker.
 */
export function Empty(p: { title: string; why?: string;
  /** The kicker over the title; left out, "Nothing here". */
  kicker?: string; filtered?: boolean; onClear?: () => void;
  action?: ReactNode; compact?: boolean;
  /** An optional "Load sample data" action (U24): the caller owns the
   * words (EN and AR) and what loading does; demo store only. */
  sampleImport?: { label: string; onLoad(): void };
  /** A small decorative drawing above the kicker. */
  art?: EmptyArtName }) {
  const { t } = useLocale();
  const filtered = p.filtered === true;
  return (
    <div className={s["emptyState"]} role="status"
      data-compact={p.compact === true || undefined}
      data-art={p.art !== undefined || undefined}>
      {p.art !== undefined && (
        <EmptyArt name={p.art} className={s["emptyArt"]} />
      )}
      <span className={s["emptyKicker"]}>{p.kicker ?? (filtered
        ? t("tpl.noResults") : t("tpl.nothingHere"))}</span>
      <h2 className={s["emptyTitle"]}>{p.title}</h2>
      {p.why !== undefined && p.why !== "" && <p>{p.why}</p>}
      {(p.action !== undefined || p.sampleImport !== undefined ||
        (filtered && p.onClear !== undefined)) && (
        <span className={s["emptyActs"]}>
          {p.action}
          {p.sampleImport !== undefined && (
            <button type="button" className={buttonClass("secondary")}
              onClick={p.sampleImport.onLoad}>{p.sampleImport.label}
            </button>
          )}
          {filtered && p.onClear !== undefined && (
            <button type="button" className={buttonClass("secondary")}
              onClick={p.onClear}>{t("tpl.clearAll")}</button>
          )}
        </span>
      )}
    </div>
  );
}
