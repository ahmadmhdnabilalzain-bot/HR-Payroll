import type { ReactNode } from "react";
import s from "./tempstaff.module.css";

export function Field(p: { id: string; label: string; value: string;
  onChange: (v: string) => void; type?: string; hint?: string }) {
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={p.id}>{p.label}</label>
      <input id={p.id} className={s.input} type={p.type ?? "text"}
        value={p.value} onChange={(e) => p.onChange(e.target.value)}
        {...(p.hint === undefined ? {} : { placeholder: p.hint })} />
    </div>
  );
}

export function Pick(p: { id: string; label: string; value: string;
  onChange: (v: string) => void;
  options: readonly { value: string; label: string }[];
  blank?: string }) {
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={p.id}>{p.label}</label>
      <select id={p.id} className={s.input} value={p.value}
        onChange={(e) => p.onChange(e.target.value)}>
        {p.blank !== undefined && <option value="">{p.blank}</option>}
        {p.options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>))}
      </select>
    </div>
  );
}

export function Shell(p: { children: ReactNode }) {
  return <div className={s.block}>{p.children}</div>;
}
