import { fils } from "@payroll/engine";
import { useId, type ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { parseAmountInput } from "../i18n/amount-input";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { PageHead, type Crumb } from "../ui/templates";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";
import { isFils, type Fils } from "./model";
import type { Say, WordKey } from "./words";
import s from "./assets.module.css";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: Fils; size?: "sm" | "md" }) {
  return <Money value={fils(BigInt(p.n))} size={p.size ?? "sm"}
    tween={false} />;
}

/** An amount a person typed, in whole fils; null when it is not one. */
export function tryAmt(text: string): Fils | null {
  try {
    const n = Number(parseAmountInput(text));
    return isFils(n) ? n : null;
  } catch {
    return null;
  }
}

/** Fils as the plain text an input starts with: "1250.50". */
export const plainAmt = (n: Fils): string =>
  `${Math.trunc(n / 100)}.${String(n % 100).padStart(2, "0")}`;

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
  ["tab.register", ["register"]], ["tab.categories", ["categories"]],
  ["tab.run", ["run"]], ["tab.report", ["report"]],
];

/** The four pages of Fixed assets, one row; the current one is marked. */
export function Tabs(p: { at: string; say: Say }) {
  return (
    <nav aria-label={p.say("tab.label")}>
      <ul className={s.tabs}>
        {TABS.map(([k, rest]) => (
          <li key={k}>
            <a href={hrefOf("assets", ...rest)}
              aria-current={rest[0] === p.at ? "page" : undefined}>
              {p.say(k)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

const TONE: Record<string, KitTone> = { posted: "positive",
  booked: "positive", "signed-off": "positive", paid: "positive",
  inuse: "positive", waiting: "attention", open: "info",
  declined: "critical", disposed: "neutral", full: "neutral",
  withdrawn: "neutral" };

/** A state as an icon and its word (the word is the state). */
export function Status(p: { state: string; word: string }) {
  return <StatusChip tone={TONE[p.state] ?? "neutral"}>{p.word}
  </StatusChip>;
}

/** A titled block: a Card with its SectionHeader. Set `informational`
 * when nothing in it opens anything; a block holding links or buttons
 * is a `container`. */
export function Block(p: { title: string; children: ReactNode;
  level?: 2 | 3; informational?: boolean; container?: boolean;
  variant?: "elevated" | "flat" }) {
  const id = useId();
  return (
    <Card as="section" labelledBy={id} pad="md"
      variant={p.variant ?? "elevated"}
      informational={p.informational === true}
      container={p.container === true}>
      <SectionHeader id={id} level={p.level ?? 2} title={p.title} />
      {p.children}
    </Card>
  );
}

/** A note: a flat card that informs. `linked` when it holds a link. */
export function Note(p: { children: ReactNode; linked?: boolean }) {
  return (
    <Card variant="flat" pad="sm" informational={p.linked !== true}
      container={p.linked === true}>
      <p className={s.noteText}>{p.children}</p>
    </Card>
  );
}

/** The method line every page carries, so it is never in doubt. */
export function Method(p: { say: Say }) {
  return (
    <Note><strong>{p.say("method.name")}</strong>{" "}
      {p.say("method.formula")} {p.say("method.rounding")}{" "}
      {p.say("method.start")}</Note>
  );
}
