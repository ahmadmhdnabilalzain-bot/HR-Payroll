import { fils } from "@payroll/engine";
import { useId, type ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { Card, SectionHeader, StatusChip, type KitTone } from "../ui/kit";
import { PageHead, type Crumb, type HeaderState } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import type { Fils } from "./model";
import type { Pay } from "./usePay";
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
    <div className={tpl.page}>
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

/**
 * A titled block on the page: a kit card whose title row is the kit's
 * SectionHeader, named by it. `info` marks a block that only shows
 * information (no control in it); otherwise it holds real controls.
 */
export function Block(p: { title: string; info?: boolean;
  children: ReactNode }) {
  const id = useId();
  const info = p.info === true;
  return (
    <Card as="section" labelledBy={id} pad="md" className={s.stack}
      informational={info} container={!info}>
      <SectionHeader id={id} title={p.title} />
      {p.children}
    </Card>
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

/** The tone of each bill, batch and account state (never colour alone:
 * StatusChip keeps the word and its own mark). */
const TONE: Record<string, KitTone> = { draft: "neutral",
  waiting: "attention", "signed-off": "info", booked: "positive",
  paid: "positive", declined: "critical" };

export function Status(p: { state: string; word: string }) {
  return (
    <span data-state={p.state}>
      <StatusChip tone={TONE[p.state] ?? "neutral"}>{p.word}</StatusChip>
    </span>
  );
}

export const crumb = (pay: Pay, key: WordKey, rest: string[]): ReactNode => (
  <p className={s.back}>
    <a href={hrefOf("payables", ...rest)}>{pay.say(key)}</a>
  </p>
);
