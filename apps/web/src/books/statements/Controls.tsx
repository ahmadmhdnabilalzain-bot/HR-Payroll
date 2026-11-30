import { hrefOf } from "../../demo/route";
import { formatMonth } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { StatementsData } from "./useStatements";
import { useSay, type WordKey } from "./words";
import s from "./statements.module.css";

export const TABS = ["trial", "income", "balance", "cash"] as const;
export type Tab = (typeof TABS)[number];

export const tabOf = (x: string | undefined): Tab =>
  TABS.find((t) => t === x) ?? "trial";

/** The month picker, and (when asked) the comparative switch. */
export function PeriodControls(p: { d: StatementsData;
  compare: boolean }) {
  const say = useSay();
  const { lang } = useLocale();
  const { d } = p;
  return (
    <div className={s.controls}>
      <label className={s.field}>{say("month")}
        <select className={s.select} value={d.period}
          onChange={(e) => d.setPeriod(e.target.value)}>
          {[...d.periods].reverse().map((m) => (
            <option key={m} value={m}>{formatMonth(m, lang)}</option>))}
        </select>
      </label>
      {p.compare && (
        <label className={s.check}>
          <input type="checkbox" checked={d.comparative}
            onChange={(e) => d.setComparative(e.target.checked)} />
          {say("compare")}
        </label>)}
    </div>
  );
}

/** The four statements as links, so each has its own address. */
export function TabLinks(p: { tab: Tab }) {
  const say = useSay();
  return (
    <nav className={s.tabs} aria-label={say("tabs")}>
      {TABS.map((t) => (
        <a key={t} className={s.tab}
          href={hrefOf("books", "statements", t)}
          {...(t === p.tab ? { "aria-current": "page" as const } : {})}>
          {say(`tab.${t}` as WordKey)}</a>))}
    </nav>
  );
}
