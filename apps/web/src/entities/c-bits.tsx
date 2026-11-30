import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { PageHead } from "../ui/templates";
import type { C } from "./c-use";
import s from "./moves.module.css";
import t from "../ui/templates/templates.module.css";

/** The page frame of both screens. */
export function Page(p: { title: string; children: ReactNode }) {
  return (
    <div className={t.page}>
      <PageHead title={p.title} />
      {p.children}
    </div>
  );
}

/** An entity as a chip that opens its profile. */
export function EntityChip(p: { id: string; c: C }) {
  return <a className={s.chip} href={hrefOf("entities", "profile", p.id)}>
    {p.c.entity(p.id)}</a>;
}

/** A person's name, linking to their pay page. */
export function PersonLink(p: { id: string; c: C }) {
  return <a href={hrefOf("entities", "pay", p.id)}>{p.c.person(p.id)}</a>;
}

/** A typed amount: masked and read only while amounts are hidden, so
 * no figure sits on screen in an input either. */
export function MoneyField(p: { label: string; value: string;
  onChange: (v: string) => void }) {
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  return (
    <label className={s.field}>{p.label}
      <input value={hidden ? MONEY_MASK : p.value} readOnly={hidden}
        inputMode="decimal" dir="ltr"
        onChange={(e) => p.onChange(e.target.value)} /></label>
  );
}
