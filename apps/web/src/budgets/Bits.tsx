import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { StatusChip, type KitTone } from "../ui/kit";
import type { Fils } from "./model";
import type { Bud } from "./useBud";
import type { Say, WordKey } from "./words";
import b from "../ui/button.module.css";
import s from "./budgets.module.css";
import { PageHead, type Crumb } from "../ui/templates";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: Fils | number; signed?: boolean }) {
  return <Money value={fils(BigInt(p.n))} size="sm" tween={false}
    signed={p.signed === true} />;
}

/**
 * An amount field. While amounts are hidden (the switch, or the IT
 * manager) it shows the mask and cannot be edited, so no figure is on
 * screen in an input either.
 */
export function AmountInput(p: { label: string; value: string;
  onChange: (v: string) => void; compact?: boolean; invalid?: boolean }) {
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  return (
    <label className={p.compact === true ? s.cell : s.field}>
      <span className={p.compact === true ? s.cellLabel : undefined}>
        {p.label}</span>
      <input value={hidden ? MONEY_MASK : p.value} readOnly={hidden}
        inputMode="decimal" dir="ltr"
        {...(p.invalid === true ? { "aria-invalid": true } : {})}
        onChange={(e) => p.onChange(e.target.value)} /></label>
  );
}

/** The shared D head (title at 28, breadcrumb, one state word) over
 * the page; `actions` holds at most one filled button. */
export function Page(p: { title: string; children: ReactNode;
  lede?: string; actions?: ReactNode; crumbs?: Crumb[] }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} lede={p.lede} actions={p.actions}
        crumbs={p.crumbs} />
      {p.children}
    </div>
  );
}

const TABS: [WordKey, string[]][] = [
  ["tab.home", []], ["tab.plan", ["plan"]],
  ["tab.actual", ["actual"]], ["tab.approval", ["approval"]],
];

/** The four pages of Budgets, one row; the current one is marked. */
export function Tabs(p: { at: string; say: Say }) {
  return (
    <nav aria-label={p.say("tab.label")}>
      <ul className={`${b.seg} ${b.segWrap} ${s.tabs}`}>
        {TABS.map(([k, rest]) => (
          <li key={k}>
            <a className={b.segItem} href={hrefOf("budgets", ...rest)}
              aria-current={(rest[0] ?? "") === p.at ? "page" : undefined}>
              {p.say(k)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

/** A budget's tone: the word says the state; the tone adds the colour. */
const TONE: Record<string, KitTone> = { waiting: "attention",
  "signed-off": "positive", booked: "positive", paid: "positive",
  declined: "critical" };

export function Status(p: { state: string; word: string }) {
  return (
    <span className={s.status} data-state={p.state}>
      <StatusChip tone={TONE[p.state] ?? "neutral"}>{p.word}</StatusChip>
    </span>
  );
}

export const crumb = (bud: Bud, key: WordKey, rest: string[]): ReactNode => (
  <p className={s.muted}>
    <a href={hrefOf("budgets", ...rest)}>{bud.say(key)}</a>
  </p>
);
