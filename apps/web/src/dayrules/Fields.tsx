import type { ReactNode } from "react";
import { fromMinute, toMinute } from "./clock";
import s from "./dayrules.module.css";

/** A whole-number field. */
export function NumField(p: { label: string; value: number;
  onChange(v: number): void; min?: number; max?: number; step?: number;
  disabled?: boolean; help?: string; id: string }) {
  return (
    <label className={s.field} htmlFor={p.id}>
      <span>{p.label}</span>
      <input id={p.id} type="number" inputMode="decimal" value={p.value}
        min={p.min ?? 0} max={p.max} step={p.step ?? 1}
        disabled={p.disabled === true}
        onChange={(e) => {
          const v = Number(e.target.value);
          p.onChange(Number.isFinite(v) ? v : 0);
        }} />
      {p.help !== undefined && <span className={s.muted}>{p.help}</span>}
    </label>
  );
}

/** A clock-time field holding minutes from midnight (null: empty). */
export function TimeField(p: { label: string; value: number | null;
  onChange(v: number | null): void; disabled?: boolean; id: string }) {
  return (
    <label className={s.field} htmlFor={p.id}>
      <span>{p.label}</span>
      <input id={p.id} type="time" disabled={p.disabled === true}
        value={p.value === null ? "" : fromMinute(p.value)}
        onChange={(e) => p.onChange(toMinute(e.target.value))} />
    </label>
  );
}

export function Facts(p: { rows: readonly [string, ReactNode][] }) {
  return (
    <dl className={s.facts}>
      {p.rows.map(([k, v]) => (
        <div key={k} className={s.fact}><dt>{k}</dt><dd>{v}</dd></div>))}
    </dl>
  );
}
