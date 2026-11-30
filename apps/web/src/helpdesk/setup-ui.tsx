import type { ReactNode } from "react";
import b from "../ui/button.module.css";
import { Field } from "./bits";
import s from "./setup.module.css";

/** Small form controls the Setup sections share. */

export function Text(p: { label: string; value: string;
  onChange: (v: string) => void; dir?: "ltr" | "rtl";
  numeric?: boolean }) {
  return (
    <Field label={p.label}>
      <input value={p.value}
        {...(p.dir === undefined ? {} : { dir: p.dir })}
        {...(p.numeric === true ? { inputMode: "numeric" as const } : {})}
        onChange={(e) => p.onChange(e.target.value)} /></Field>
  );
}

export function Area(p: { label: string; value: string;
  onChange: (v: string) => void; dir?: "ltr" | "rtl" }) {
  return (
    <Field label={p.label}>
      <textarea value={p.value}
        {...(p.dir === undefined ? {} : { dir: p.dir })}
        onChange={(e) => p.onChange(e.target.value)} /></Field>
  );
}

export function Pick(p: { label: string; value: string;
  options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <Field label={p.label}>
      <select value={p.value}
        onChange={(e) => p.onChange(e.target.value)}>
        {p.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select></Field>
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

/** A multi-select: one checkbox per choice. */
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
    <button type="button"
      className={`${b.btn} ${p.primary === true ? b.primary
        : b.secondary}`}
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

/** Comma separated words to a clean list. */
export const listOf = (t: string): string[] => t.split(/[,،]/)
  .map((x) => x.trim()).filter((x) => x !== "");
