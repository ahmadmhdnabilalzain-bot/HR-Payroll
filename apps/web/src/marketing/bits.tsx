import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { Money } from "../ui/Money";
import { Empty as SharedEmpty, PageHead } from "../ui/templates";
import { useDemo } from "../demo/state";
import { useMarketing, type Mkt } from "./useMarketing";
import type { WordKey } from "./words";
import s from "./marketing.module.css";

/** An amount (whole fils): always through <Money/>, so Hide amounts
 * and the IT manager's mask apply. */
export function Amt(p: { n: number }) {
  return <Money value={fils(BigInt(p.n))} size="sm" />;
}

/** "1,250.50" or "AED 1250" to whole fils; null when not an amount. */
export function parseAmount(text: string): number | null {
  const t = text.replace(/^\s*AED\s*/i, "").replace(/[,\s]/g, "");
  const m = /^(\d{1,11})(?:\.(\d{1,2}))?$/.exec(t);
  if (m === null) return null;
  const n = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(n) && n <= 100_000_000_000 ? n : null;
}

/** An amount field; while amounts are hidden it shows the mask and
 * cannot be edited. */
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

export function Page(p: { title: string; children: ReactNode;
  actions?: ReactNode }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} actions={p.actions} />
      {p.children}
    </div>
  );
}

export function Field(p: { label: string; children: ReactNode;
  hint?: string }) {
  return (
    <label className={s.field}>{p.label}{p.children}
      {p.hint === undefined ? null
        : <span className={s.muted}>{p.hint}</span>}</label>
  );
}

export function Empty(p: { text: string }) {
  return <SharedEmpty compact title={p.text} />;
}

/** The standing label on anything that comes from a demo adapter. */
export function DemoNote(p: { text?: string }) {
  const { say } = useMarketing();
  return <p className={s.demo} role="note">
    {p.text ?? say("core.demo.note")}</p>;
}

const TABS: [WordKey, string[]][] = [
  ["core.tab.home", []], ["core.tab.campaigns", ["campaigns"]],
  ["core.tab.audiences", ["audiences"]],
  ["core.tab.templates", ["templates"]], ["core.tab.forms", ["forms"]],
  ["core.tab.links", ["links"]], ["core.tab.leads", ["leads"]],
  ["core.tab.events", ["events"]], ["core.tab.calendar", ["calendar"]],
  ["core.tab.performance", ["performance"]],
];

/** The module's tab bar; `at` is the first path part of the page. */
export function Tabs(p: { at: string }) {
  const { say } = useMarketing();
  return (
    <nav aria-label={say("core.tab.label")}>
      <ul className={s.tabs}>
        {TABS.map(([k, rest]) => (
          <li key={k}>
            <a href={hrefOf("marketing", ...rest)}
              aria-current={(rest[0] ?? "") === p.at ? "page"
                : undefined}>{say(k)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

/** A small status word in a pill. */
export function Pill(p: { children: ReactNode; kind?: string }) {
  return <span className={s.pill} {...(p.kind === undefined ? {}
    : { "data-kind": p.kind })}>{p.children}</span>;
}

/** `#/marketing/<rest>`. */
export const mktHref = (...rest: string[]): string =>
  hrefOf("marketing", ...rest);

export type { Mkt };
