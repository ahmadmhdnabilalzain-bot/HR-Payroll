import type { ReactNode } from "react";
import type { ShiftCell } from "../demo/data/shifts-types";
import type { DemoData } from "../demo/data/types";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import b from "../ui/button.module.css";
import { PageHead, StatusPill } from "../ui/templates";
import { isPublished, type Scope, type ShiftsView } from "./model";
import {
  nextMonday,
  shiftsHref,
  TABS,
  type Tab,
  type Where,
} from "./route";
import tpl from "../ui/templates/templates.module.css";
import s from "./shifts.module.css";

/** "2 to 8 November 2026". */
export function weekText(d: DemoData, monday: string): string {
  const days = d.shifts.lib.datesOf(monday, 1);
  const a = d.shifts.lib.dayWord(days[0]!).slice(4);
  const z = d.shifts.lib.dayWord(days[6]!).slice(4);
  return `${a} to ${z}`;
}

const TAB_KEY: Record<Tab, MessageKey> = { roster: "swShifts.paTabRoster",
  coverage: "swShifts.paTabCoverage", open: "swShifts.paTabOpen",
  patterns: "swShifts.paTabPatterns", pay: "swShifts.paTabPay",
  reports: "swShifts.paTabReports" };

/** Tabs, then the page; a branch and week picker where it needs one. */
export function Frame(p: { where: Where; scope: Scope; title: string;
  lede: string; actions?: ReactNode; pick?: "week" | "branch" | "none";
  children: ReactNode }) {
  const { t } = useLocale();
  const { data } = useDemo();
  const w = p.where;
  const tabs = TABS.filter(([id]) => id !== "pay" || p.scope.sawCost ||
    p.scope.role === "manager");
  return (
    <section className={`${tpl.page} ${s.page}`} aria-labelledby="shifts-h">
      <PageHead id="shifts-h" title={p.title} lede={p.lede}
        actions={p.actions} />
      <nav aria-label={t("swShifts.paShiftsAria")}><ul className={s.tabs}>
        {tabs.map(([id]) => (
          <li key={id}><a className={s.tab} href={shiftsHref(id, w.branchId,
            w.monday)} aria-current={id === w.tab ? "page" : undefined}>
            {t(TAB_KEY[id])}</a></li>
        ))}
      </ul></nav>
      {p.pick !== "none" && (
        <div className={s.bar}>
          <BranchPick where={w} scope={p.scope} />
          {p.pick !== "branch" && <WeekPick where={w} d={data} />}
        </div>
      )}
      {p.children}
    </section>
  );
}

function BranchPick(p: { where: Where; scope: Scope }) {
  const { t } = useLocale();
  const { data } = useDemo();
  return (
    <nav aria-label={t("swShifts.paBranchAria")}><ul className={s.tabs}>
      {p.scope.branchIds.map((id) => (
        <li key={id}><a className={s.tab} href={shiftsHref(p.where.tab, id,
          p.where.monday)} aria-current={id === p.where.branchId ? "page"
          : undefined}>{data.shifts.branch(id).name}</a></li>
      ))}
    </ul></nav>
  );
}

function WeekPick(p: { where: Where; d: DemoData }) {
  const { t } = useLocale();
  const { state } = useDemo();
  const prev = nextMonday(p.d, p.where.monday, -1);
  const next = nextMonday(p.d, p.where.monday, 1);
  const w = p.where;
  const link = (m: string | null, word: string): ReactNode => m === null
    ? <span className={`${b.btn} ${b.quiet}`} aria-disabled="true">
      {word}</span>
    : <a className={`${b.btn} ${b.secondary}`}
      href={shiftsHref(w.tab, w.branchId, m)}>{word}</a>;
  const pub = isPublishedIn(state.shifts, p.d, w.branchId, w.monday);
  return (
    <div className={s.row}>
      {link(prev, t("swShifts.paPrev"))}
      <strong>{weekText(p.d, w.monday)}</strong>
      {link(next, t("swShifts.paNext"))}
      <StatusPill tone={pub ? "ok" : "warn"} pill>
        {pub ? t("swShifts.paPublished") : t("swShifts.paDraft")}
      </StatusPill>
    </div>
  );
}

function isPublishedIn(sh: ShiftsViewState, d: DemoData, branchId: string,
  monday: string): boolean {
  return monday <= d.shifts.publishedUntil ||
    sh.published[`${branchId}|${monday}`] !== undefined;
}
type ShiftsViewState = ShiftsView["s"];

const KIND_WORD: Record<ShiftCell["kind"], MessageKey | null> = {
  shift: null, off: "swShifts.paOff", rest: "swShifts.paRest",
  leave: "swShifts.paLeave", holiday: "swShifts.paHoliday",
  away: "swShifts.paAway" };

/** One day of one person: what they are on, in words. */
export function CellFace(p: { d: DemoData; cell: ShiftCell;
  here?: string }) {
  const { t } = useLocale();
  const c = p.cell;
  if (c.kind !== "shift" || c.shiftId === null) {
    const key = c.kind === "leave" && c.pending ? "swShifts.paLeaveWait"
      : KIND_WORD[c.kind];
    const word = c.kind === "holiday" ? c.holiday ?? t("swShifts.paHoliday")
      : key === null ? "" : t(key);
    return <span>{word}</span>;
  }
  const def = p.d.shifts.shifts.find((x) => x.id === c.shiftId)!;
  const away = p.here !== undefined && c.branchId !== p.here;
  return (
    <>
      <span>{def.label}{c.ramadan ? t("swShifts.paRamadan") : ""}{away
        ? t("swShifts.paAt", { branch: p.d.shifts.branch(c.branchId).name })
        : ""}</span>
      <span className={s.cellHours}>{p.d.shifts.lib.hours(def, c.ramadan,
        c.date)}</span>
    </>
  );
}

export const tabHref = (t: Tab, w: Where): string =>
  shiftsHref(t, w.branchId, w.monday);
