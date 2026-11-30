import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { Status as Mark, type Tone } from "../ui/Status";
import type { HeaderState } from "../ui/templates/StateWord";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import s from "../payables/payables.module.css";
import pc from "./purchase.module.css";
import type { Fils } from "./model";
import type { Pur } from "./usePur";
import type { Say, WordKey } from "./words";

/** An amount: always through <Money/>, so Hide amounts masks it. */
export function Amt(p: { n: Fils }) {
  return <Money value={fils(BigInt(p.n))} size="sm" />;
}

/** An amount field; a masked read-only box while amounts are hidden. */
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
export function Page(p: { title: string; children?: ReactNode;
  lede?: string; actions?: ReactNode; crumbs?: Crumb[];
  state?: HeaderState }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} lede={p.lede} actions={p.actions}
        crumbs={p.crumbs} state={p.state} />
      {p.children}
    </div>
  );
}

const TABS: [WordKey, string[]][] = [
  ["tab.home", []], ["tab.req", ["requisitions"]], ["tab.rfq", ["rfq"]],
  ["tab.orders", ["orders"]], ["tab.receipts", ["receipts"]],
  ["tab.bills", ["bills"]], ["tab.commit", ["commitments"]],
  ["tab.perf", ["performance"]], ["tab.settings", ["settings"]],
];

/** The pages of Purchase, one row; the current one is marked. */
export function Tabs(p: { at: string; say: Say }) {
  return (
    <nav aria-label={p.say("tab.label")} className={pc.nav}>
      <ul className={`${s.tabs} ${pc.tabs}`}>
        {TABS.map(([k, rest]) => (
          <li key={k}>
            <a href={hrefOf("purchase", ...rest)}
              aria-current={(rest[0] ?? "") === p.at ? "page" : undefined}>
              {p.say(k)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

const TONE: Record<string, Tone> = { booked: "done", "signed-off": "done",
  sent: "done", paid: "done", received: "done", waiting: "check",
  declined: "bad", failed: "bad" };

/** A state as a dot and a word (the shared mark), never colour alone. */
export function Status(p: { state: string; word: string }) {
  return <Mark tone={TONE[p.state] ?? "neutral"}>{p.word}</Mark>;
}

/** The page head's state word for a purchase state. */
export const headState = (state: string, word: string): HeaderState => ({
  word, tone: state === "declined" ? "danger" : state === "waiting"
    ? "warning" : TONE[state] === "done" ? "success" : "neutral" });

/** The trail "Purchase / <list>" above a document or form page. */
export const trail = (pur: Pur, key: WordKey, rest: string[]): Crumb[] => [
  { label: pur.say("tab.label"), href: hrefOf("purchase") },
  { label: pur.say(key), href: hrefOf("purchase", ...rest) }];

export const crumb = (pur: Pur, key: WordKey, rest: string[]): ReactNode => (
  <p className={s.muted}>
    <a href={hrefOf("purchase", ...rest)}>{pur.say(key)}</a>
  </p>
);

/** Whole fils as the plain text an amount input starts with. */
export { plainAmt, tryAmt } from "../payables/util";
import { PageHead, type Crumb } from "../ui/templates";
