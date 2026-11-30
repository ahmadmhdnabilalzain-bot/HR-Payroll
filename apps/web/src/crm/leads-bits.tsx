import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import s from "./crm-leads.module.css";

/** `#/crm/<rest>`: one place that names the module's section. */
export const crmHref = (...rest: string[]): string =>
  hrefOf("crm" as never, ...rest);

/** The e-mail shape check used by the forms (empty is allowed). */
export const emailOk = (v: string): boolean =>
  v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Digits, plus, spaces, brackets and dashes only (as the reducer). */
export const phoneOk = (v: string): boolean => /^[+0-9 ()-]*$/.test(v);

/** A label and a value, one line of a record's details. */
export function Row(p: { label: string; children: ReactNode }) {
  const empty = p.children === "" || p.children === null;
  return (
    <div className={s.kv}>
      <dt className={s.muted}>{p.label}</dt>
      <dd className={s.dd}>{empty ? "-" : p.children}</dd>
    </div>
  );
}

/** Messages after a failed save, announced once the user has tried. */
export function Problems(p: { tried: boolean; list: string[] }) {
  if (!p.tried || p.list.length === 0) return null;
  return (
    <ul className={s.checks} role="alert">
      {p.list.map((x) => <li key={x}>{x}</li>)}
    </ul>
  );
}
