import type { ReactNode } from "react";
import type { ScheduleCellRow } from "../demo/data/time-types";
import { hrefOf } from "../demo/route";
import type { DemoState, Section } from "../demo/state";
import type { TaskLinkType } from "../demo/tasks-state";
import { mayOpen } from "../nav/registry";
import type { Tone } from "../people/words";
import { daysFrom, dueWords, type TaskPhase } from "../tasks/model";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey, T } from "../i18n/t";
import type { Lang } from "../i18n/types";
import { dayText } from "../people/words";
import { Status } from "../time/shared";
import type { Presence, TaskView } from "./model";
import s from "./ops.module.css";
import type { Viewer } from "../nav/seats";

/**
 * A link to one item (a task here). SEAM: the shared <ItemLink> from
 * the item1 package replaces this when it lands (DEMO.md); the props
 * are the same: type, id, href and the words.
 */
export function ItemLink(p: { type: "task"; id: string; href: string;
  children: ReactNode }) {
  return (
    <a className={s.link} href={p.href} data-item-type={p.type}
      data-item-id={p.id}>{p.children}</a>
  );
}

export const PHASE: Record<TaskPhase, [MessageKey, Tone]> = {
  overdue: ["swOkrOps.opsPhaseOverdue", "danger"],
  "due-today": ["swOkrOps.opsPhaseDueToday", "warn"],
  "on-track": ["swOkrOps.opsPhaseOnTrack", "ok"],
  done: ["swOkrOps.opsPhaseDone", "neutral"] };

export function PhaseStatus(p: { phase: TaskPhase }) {
  const { t } = useLocale();
  const [w, tone] = PHASE[p.phase];
  return <Status tone={tone}>{t(w)}</Status>;
}

export const PRESENCE: Record<Presence, [MessageKey, Tone]> = {
  present: ["swOkrOps.opsPresIn", "ok"],
  late: ["swOkrOps.opsPresLate", "warn"],
  absent: ["swOkrOps.opsPresAbsent", "danger"],
  leave: ["swOkrOps.opsPresLeave", "neutral"],
  remote: ["swOkrOps.opsPresRemote", "ok"],
  "not-yet": ["swOkrOps.opsPresNotYet", "neutral"] };

export function PresenceStatus(p: { presence: Presence }) {
  const { t } = useLocale();
  const [w, tone] = PRESENCE[p.presence];
  return <Status tone={tone}>{t(w)}</Status>;
}

const KIND_WORD: Record<ScheduleCellRow["kind"], MessageKey> = {
  day: "swOkrOps.opsKindDay", late: "swOkrOps.opsKindLate",
  night: "swOkrOps.opsKindNight", off: "swOkrOps.opsKindOff",
  leave: "swOkrOps.opsKindLeave", holiday: "swOkrOps.opsKindHoliday" };

/** "Day, 08:00 to 17:00", "Leave, waiting", "Public holiday". */
export function shiftWords(c: ScheduleCellRow, t: T): string {
  if (c.kind === "leave") {
    return c.pending ? t("swOkrOps.opsShiftLeaveWaiting")
      : t("swOkrOps.opsKindLeave");
  }
  if (c.kind === "holiday") return c.holiday ?? t("swOkrOps.opsKindHoliday");
  return c.hours === null ? t(KIND_WORD[c.kind])
    : t("swOkrOps.opsShiftHours", { kind: t(KIND_WORD[c.kind]),
      hours: c.hours });
}

/** The pill in a schedule cell: the kind, then the hours under it. */
export function ShiftPill(p: { cell: ScheduleCellRow; swap?: boolean }) {
  const { t } = useLocale();
  const c = p.cell;
  const hours = c.hours?.replace(" to ", "–") ?? null;
  return (
    <span className={s.shift} data-kind={c.kind}
      data-pending={c.pending} data-swap={p.swap === true}
      title={shiftWords(c, t)}>
      <span>{c.kind === "holiday" ? t("swOkrOps.opsShiftHoliday")
        : t(KIND_WORD[c.kind])}</span>
      {hours !== null && <small>{hours}</small>}
      {c.kind === "leave" && c.pending && (
        <small>{t("swOkrOps.opsShiftWaiting")}</small>)}
    </span>
  );
}

/** The href when the role may open it, else null (never a dead end). */
export function hrefIfOpen(role: Viewer, section: Section,
  ...rest: string[]): string | null {
  return mayOpen(role, { section, rest }) ? hrefOf(section, ...rest)
    : null;
}

/** Where a task's link goes: a goal's page, else nowhere. */
export function linkHref(role: Viewer, l: { type: string;
  id: string } | null): string | null {
  if (l === null) return null;
  const t = l.type as TaskLinkType;
  if (t === "meeting") return hrefIfOpen(role, "meetings", l.id);
  return t === "goal" ? hrefIfOpen(role, "people", "growth", "goals")
    : null;
}

/** "Goal: Payments sent before the daily cut-off", "Project: ...". */
export function linkWords(l: TaskView["linkedTo"], t: T): string | null {
  if (l !== null && l.type === "meeting") return t("swW2C.opsFromMeeting");
  if (l === null || l.label === "") return null;
  return t(l.type === "goal" ? "swOkrOps.opsGoal" : "swOkrOps.opsProject",
    { title: l.label });
}

/** "Today", "Tomorrow, 28 October", "2 days overdue, 25 October". */
export function deadlineText(t: TaskView, asOf: string, lang: Lang,
  tr: T): string {
  const day = dayText(t.dueDate, lang);
  const n = daysFrom(asOf, t.dueDate);
  if (n === 0) return tr("swOkrOps.opsDeadlineToday", { day });
  if (n === 1) return tr("swOkrOps.opsDeadlineTomorrow", { day });
  if (n < 0 && t.phase !== "done") {
    return tr("swOkrOps.opsDeadlineOverdue", { count: -n, day });
  }
  return day;
}

export const dueOf = (t: TaskView, asOf: string): string =>
  t.phase === "done" ? "Done" : dueWords(t.dueDate, asOf);

/** The KPI strip: label, figure and an optional tone. */
export function Strip(p: { items: { label: string; value: ReactNode;
  tone?: "warn" | "stop" | undefined; pressed?: boolean;
  onClick?: () => void }[]; label: string }) {
  return (
    <dl className={s.strip} aria-label={p.label}>
      {p.items.map((x) => (
        <div key={x.label} data-tone={x.tone}>
          <dt>{x.label}</dt>
          <dd>{x.onClick === undefined ? x.value : (
            <button type="button" className={s.stripBtn}
              aria-pressed={x.pressed === true} onClick={x.onClick}>
              {x.value}</button>
          )}</dd>
        </div>
      ))}
    </dl>
  );
}
