import { useId, type ReactNode } from "react";
import { APPR_SCALE, apprRatingText } from "../../demo/data/appraisal-rules";
import type { ApprSpreadRow } from "../../demo/data/appraisal-rules";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import s from "./appraisal.module.css";

/**
 * A titled block as a kit card (Visual v2): the title row, then the
 * body. The title names the section (aria-labelledby). The wrapper
 * section carries the accessible name `label` (default: the title);
 * the kit Card takes no aria-label, so the name sits on the wrapper.
 */
export function Panel(p: { title: string; label?: string | undefined;
  children: ReactNode; className?: string | undefined;
  informational?: boolean | undefined }) {
  const id = useId();
  return (
    <Card as="section" ariaLabel={p.label ?? p.title} pad="md"
      className={p.className} informational={p.informational === true}>
      <SectionHeader level={2} id={id} title={p.title} />
      <div className={s.block}>{p.children}</div>
    </Card>
  );
}

/** A rating chosen with five buttons, named by the plain scale. */
export function RatingPicker(p: { value: number | null | undefined;
  onChange(n: number): void; disabled?: boolean; label: string }) {
  return (
    <span className={s.rate} role="radiogroup" aria-label={p.label}>
      {APPR_SCALE.map((x) => (
        <button key={x.rating} type="button" role="radio"
          aria-checked={p.value === x.rating} disabled={p.disabled === true}
          aria-label={`${p.label}: ${x.rating}, ${x.label}`}
          title={`${x.rating}, ${x.label}. ${x.plain}`}
          onClick={() => p.onChange(x.rating)}>{x.rating}</button>
      ))}
    </span>
  );
}

/** A rating as a number and its words ("4, Exceeds expectations"). */
export const ratingWords = (n: number | null | undefined): string =>
  n === null || n === undefined ? "Not rated yet"
    : `${n}, ${apprRatingText(n)}`;

/** A share as a thin bar with a label above. */
export function Meter(p: { label: string; value: number; of: number }) {
  const pct = p.of === 0 ? 0 : Math.round(p.value * 100 / p.of);
  return (
    <div className={s.meter}>
      <div className={s.meterRow}>
        <span>{p.label}</span>
        <span className="tabular">{p.value} of {p.of}</span>
      </div>
      <div className={s.meterTrack} role="img"
        aria-label={`${p.label}: ${p.value} of ${p.of}`}>
        <i style={{ inlineSize: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Ratings against the target curve: a bar for now, a mark for the target. */
export function SpreadChart(p: { rows: readonly ApprSpreadRow[];
  label: string }) {
  const top = Math.max(40, ...p.rows.flatMap((r) => [r.pct, r.targetPct]));
  return (
    <div className={s.spread} role="group" aria-label={p.label}>
      {p.rows.map((r) => (
        <div key={r.rating} className={s.spreadRow}>
          <span className="tabular">{r.rating}</span>
          <span className={s.spreadTrack} role="img"
            aria-label={`Rating ${r.rating}: ${r.count} people, ` +
              `${r.pct}% against a target of ${r.targetPct}%`}>
            <span className={s.spreadBar}
              style={{ inlineSize: `${r.pct * 100 / top}%` }} />
            <span className={s.spreadTarget}
              style={{ insetInlineStart: `${r.targetPct * 100 / top}%` }} />
          </span>
          <span className={s.spreadNum}>{r.count}, {r.pct}% of {r.targetPct}%
          </span>
        </div>
      ))}
    </div>
  );
}
