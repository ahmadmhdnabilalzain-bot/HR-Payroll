import type { ReactNode } from "react";
import { hrefOf } from "../../demo/route";
import b from "../../ui/button.module.css";
import { PageHead } from "../../ui/templates";
import { moduleOn } from "./flags";
import type { ModuleId } from "./types";
import { STATUS_WORD } from "./rules";
import type { SourceStatus } from "../../components/explain";
import type { CheckState } from "./whatif";
import s from "./intel.module.css";

export const href = (...rest: string[]): string => hrefOf("intel", ...rest);

export interface TabDef { id: string; label: string; module: ModuleId | null;
  show: boolean }

/** The module's own page links; hidden modules show none. */
export function Tabs(p: { current: string; tabs: TabDef[] }) {
  const tabs = p.tabs.filter((t) => t.show &&
    (t.module === null || moduleOn(t.module)));
  if (tabs.length < 2) return null;
  return (
    <nav aria-label="Workforce intelligence">
      <ul className={s.tabs}>
        {tabs.map((t) => (
          <li key={t.id}>
            <a className={s.tab} href={href(t.id)}
              {...(p.current === t.id ? { "aria-current": "page" as const }
                : {})}>{t.label}</a>
          </li>))}
      </ul>
    </nav>
  );
}

/** One page that says why: the module is off, or the page is not theirs. */
export function Closed(p: { off: boolean }) {
  return (
    <section className={s.page} aria-labelledby="intel-closed">
      <PageHead id="intel-closed" title={p.off ? "Not on for your company"
        : "Not available"}
      lede={p.off ? "This part of the product is switched off for your " +
        "company. HR can switch it on in Setup, under Workforce " +
        "intelligence."
        : "It may have been removed, or it is not yours to open."}
      back={{ label: "Home", href: hrefOf("home") }} />
      <p><a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
        Go to Home</a></p>
    </section>
  );
}

export function Strip(p: { items: [string, ReactNode][] }) {
  return (
    <ul className={s.strip}>
      {p.items.map(([label, value]) => (
        <li key={label} className={s.stat}>
          <span className={s.statValue}>{value}</span>
          <span className={s.statLabel}>{label}</span>
        </li>))}
    </ul>
  );
}

export function StatusMark(p: { status: SourceStatus }) {
  return (
    <span className={s.mark}>{STATUS_WORD[p.status]}</span>
  );
}

const STATE_WORD: Record<CheckState, string> = { entered: "Entered",
  missing: "Missing", required: "Required", info: "Note",
  blocked: "Blocked" };

export function StateMark(p: { state: CheckState }) {
  const strong = p.state === "missing" || p.state === "blocked";
  return (
    <span className={`${s.mark} ${strong ? s.markStrong : ""}`}>
      {STATE_WORD[p.state]}</span>
  );
}

export const BASIS = "Planning figures from the rules as read, each with " +
  "its rule's status. Not legal advice, no forecast of any outcome.";
