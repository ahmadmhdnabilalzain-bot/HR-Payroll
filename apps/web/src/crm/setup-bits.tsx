import type { ReactNode } from "react";
import s from "./crm-setup.module.css";

/** Small controls the CRM templates page shares. Labels bind to inputs. */

export function Text(p: { label: string; value: string; dir?: "ltr" | "rtl";
  onChange: (v: string) => void; inputMode?: "numeric" }) {
  return (
    <label className={s.field}>{p.label}
      <input className={s.input} value={p.value}
        {...(p.dir === undefined ? {} : { dir: p.dir })}
        {...(p.inputMode === undefined ? {} : { inputMode: p.inputMode })}
        onChange={(e) => p.onChange(e.target.value)} /></label>
  );
}

export function Pick(p: { label: string; value: string;
  options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <label className={s.field}>{p.label}
      <select className={s.input} value={p.value}
        onChange={(e) => p.onChange(e.target.value)}>
        {p.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select></label>
  );
}

export function Tick(p: { label: string; on: boolean;
  onChange: (v: boolean) => void }) {
  return (
    <label className={s.check}>
      <input type="checkbox" checked={p.on}
        onChange={(e) => p.onChange(e.target.checked)} />{p.label}</label>
  );
}

/** A multi-select by label: one checkbox per choice. */
export function Multi(p: { legend: string; picks: [string, string][];
  chosen: string[]; empty: string; onChange: (v: string[]) => void }) {
  return (
    <fieldset className={s.group}>
      <legend>{p.legend}</legend>
      {p.picks.length === 0 ? <span>{p.empty}</span> : p.picks.map(
        ([id, label]) => (
          <Tick key={id} label={label} on={p.chosen.includes(id)}
            onChange={(on) => p.onChange(on ? [...p.chosen, id]
              : p.chosen.filter((x) => x !== id))} />))}
    </fieldset>
  );
}

export function Btn(p: { children: ReactNode; onClick: () => void;
  primary?: boolean; disabled?: boolean; aria?: string }) {
  return (
    <button type="button" className={s.btn}
      data-primary={p.primary === true ? "true" : undefined}
      disabled={p.disabled === true}
      {...(p.aria === undefined ? {} : { "aria-label": p.aria })}
      onClick={p.onClick}>{p.children}</button>
  );
}

/** The list of problems, announced; nothing when there are none. */
export function Problems(p: { title: string; lines: string[] }) {
  if (p.lines.length === 0) return null;
  return (
    <div className={s.problems} role="alert">
      <strong>{p.title}</strong>
      <ul>{p.lines.map((l) => <li key={l}>{l}</li>)}</ul>
    </div>
  );
}
