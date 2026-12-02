import type { ReactNode } from "react";
import { Card, SectionHeader, type KitTone } from "../../ui/kit";
import { useRowLink } from "../../ui/RowLink";
import { type Stage } from "./model";
import s from "./devplan.module.css";

export const href = (...rest: string[]): string =>
  `#/talent-devplan/${rest.join("/")}`;

/** One list row that opens its page (the whole row is the link). */
export function PlanRow(p: { to: string; children: ReactNode }) {
  const rl = useRowLink({ href: p.to });
  return <li {...rl} className={`${rl.className} ${s.row}`}>
    {p.children}</li>;
}

export function Field(p: { label: string; children: ReactNode }) {
  return <label className={s.field}><span>{p.label}</span>
    {p.children}</label>;
}

/** A choice (select) with its options as [value, words]. */
export function Choice(p: { label: string; value: string;
  onChange(v: string): void; options: readonly (readonly [string,
    string])[]; blank?: string }) {
  return (
    <Field label={p.label}>
      <select value={p.value} onChange={(e) => p.onChange(e.target.value)}>
        {p.blank === undefined ? null : <option value="">{p.blank}</option>}
        {p.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </Field>
  );
}

export function Text(p: { label: string; value: string;
  onChange(v: string): void; type?: "text" | "date" }) {
  return <Field label={p.label}>
    <input type={p.type ?? "text"} value={p.value}
      onChange={(e) => p.onChange(e.target.value)} /></Field>;
}

/**
 * The tone of each stage's status chip: a word always comes with it,
 * so the tone is never the only signal.
 */
export const STAGE_KIT: Record<Stage, KitTone> = {
  draft: "neutral",
  "awaiting-employee": "attention",
  "awaiting-manager": "attention",
  signed: "positive",
  "in-progress": "info",
};

/**
 * A titled block of the plan: a kit card. It holds real controls (rows
 * that open, forms), so it is a container, not informational.
 */
export function Section(p: { title: string; id: string;
  children: ReactNode }) {
  return (
    <Card as="section" labelledBy={p.id} pad="md" container
      className={s.section}>
      <SectionHeader id={p.id} title={p.title} />
      {p.children}
    </Card>
  );
}
