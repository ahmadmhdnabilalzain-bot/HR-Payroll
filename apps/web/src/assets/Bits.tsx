import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { parseAmountInput } from "../i18n/amount-input";
import { Money } from "../ui/Money";
import { Status as MarkStatus, type Tone } from "../ui/Status";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { PageHead, type Crumb } from "../ui/templates";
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

/** One status mark: a dot and the word, never a filled pill. */
export function Status(p: { state: string; word: string }) {
  const tone: Tone = ["posted", "booked", "signed-off", "paid"]
    .includes(p.state) ? "done" : p.state === "waiting" ? "check"
    : p.state === "declined" ? "bad" : "neutral";
  return <MarkStatus tone={tone}>{p.word}</MarkStatus>;
}

/** The method line every page carries, so it is never in doubt. */
export function Method(p: { say: Say }) {
  return (
    <p className={s.honest}><strong>{p.say("method.name")}</strong>{" "}
      {p.say("method.formula")} {p.say("method.rounding")}{" "}
      {p.say("method.start")}</p>
  );
}
