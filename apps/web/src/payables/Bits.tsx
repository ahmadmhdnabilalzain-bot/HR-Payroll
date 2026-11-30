import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import type { Fils } from "./model";
import type { Pay } from "./usePay";
import { Status as MarkStatus, type Tone } from "../ui/Status";
import { PageHead, type Crumb, type HeaderState, type HeaderTone }
  from "../ui/templates";
import { useWords, type Say, type WordKey } from "./words";
import s from "./payables.module.css";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: Fils }) {
  return <Money value={fils(BigInt(p.n))} size="sm" />;
}

/**
 * An amount field. While amounts are hidden (the switch, or the IT
 * manager) it shows the mask and cannot be edited, so no figure is on
 * screen in an input either.
 */
export function AmountInput(p: { label: string; value: string;
  onChange: (v: string) => void; placeholder?: string }) {
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  return (
    <label className={s.field}>{p.label}
      <input value={hidden ? MONEY_MASK : p.value} readOnly={hidden}
        inputMode="decimal" dir="ltr"
        {...(hidden || p.placeholder === undefined ? {}
          : { placeholder: p.placeholder })}
        onChange={(e) => p.onChange(e.target.value)} /></label>
  );
}

/** A page of Payables: the shared head (crumb back to the overview,
 * one state word, the one primary action), then the module's tabs. */
export function Page(p: { title: string; state?: HeaderState;
  lede?: string; crumbs?: Crumb[]; actions?: ReactNode;
  children: ReactNode }) {
  const say = useWords();
  return (
    <div className={s.wrap}>
      <PageHead title={p.title}
        crumbs={p.crumbs ?? [{ label: say("ov.title"),
          href: hrefOf("payables") }]}
        {...(p.state === undefined ? {} : { state: p.state })}
        {...(p.lede === undefined ? {} : { lede: p.lede })}
        {...(p.actions === undefined ? {} : { actions: p.actions })} />
      {p.children}
    </div>
  );
}

const TABS: [WordKey, string[]][] = [
  ["tab.home", []], ["tab.suppliers", ["suppliers"]],
  ["tab.bills", ["bills"]], ["tab.payments", ["payments"]],
  ["tab.stmt", ["statement"]],
];

/** The five pages of Payables, one row; the current one is marked. */
export function Tabs(p: { at: string; say: Say }) {
  return (
    <nav aria-label={p.say("tab.label")}>
      <ul className={s.tabs}>
        {TABS.map(([k, rest]) => (
          <li key={k}>
            <a href={hrefOf("payables", ...rest)}
              aria-current={(rest[0] ?? "") === p.at ? "page" : undefined}>
              {p.say(k)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

/** The tone a bill, batch or supplier state reads in. */
export const toneOf = (state: string): Tone =>
  state === "booked" || state === "signed-off" || state === "paid"
    ? "done" : state === "waiting" ? "check"
      : state === "declined" ? "bad" : "neutral";

/** The header's state word for the same state (shape and ink). */
export const headerToneOf = (state: string): HeaderTone =>
  state === "booked" || state === "signed-off" || state === "paid"
    ? "success" : state === "waiting" ? "warning"
      : state === "declined" ? "danger" : "neutral";

/** One status mark: a dot and the word, never a filled pill. */
export function Status(p: { state: string; word: string }) {
  return <MarkStatus tone={toneOf(p.state)}>{p.word}</MarkStatus>;
}

export const crumb = (pay: Pay, key: WordKey, rest: string[]): ReactNode => (
  <p className={s.muted}>
    <a href={hrefOf("payables", ...rest)}>{pay.say(key)}</a>
  </p>
);
