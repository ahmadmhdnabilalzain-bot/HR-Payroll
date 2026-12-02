import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";
import type { PlanState } from "./calc";
import type { ExCtx } from "./explain";
import { clientOf } from "./select";
import type { Project, ProjectStatus } from "./types";
import type { WordKey } from "./words";
import { useSay } from "./words";

/** Names, dates, hours and the signed-in person the screens share. */
export function useP() {
  const say = useSay();
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const name = (id: string): string => data.employee(id).name[lang];
  const projectName = (p: Project): string => p.name[lang];
  const clientName = (p: Project): string =>
    clientOf(p.clientId)?.name[lang] ?? "";
  /** Hours to one decimal, in the reader's digits. */
  const num = (minutes: number): string =>
    formatNumber(Math.round(minutes / 6) / 10, lang);
  const hrs = (minutes: number): string =>
    say("p.hoursUnit", { h: num(minutes) });
  const date = (iso: string): string => formatDate(iso, lang);
  const ex: ExCtx = { say, hrs, num };
  return { say, lang, data, state, dispatch, name, projectName,
    clientName, hrs, num, date, ex, today: data.people.asOf,
    me: personFor(data, state.role) };
}

const TONE: Record<ProjectStatus, KitTone> = { planning: "neutral",
  active: "positive", "on-hold": "attention", done: "info" };

/** A project's status: an icon and its word (Visual v2). */
export function ProjectStatusPill(p: { status: ProjectStatus }) {
  const say = useSay();
  return <StatusChip tone={TONE[p.status]}>
    {say(`p.st.${p.status}` as WordKey)}</StatusChip>;
}

const PLAN_TONE: Record<PlanState, KitTone> = { untracked: "neutral",
  none: "neutral", within: "positive", ahead: "attention",
  over: "critical" };

/** A plan's state against the hours: an icon and its word. */
export function PlanPill(p: { state: PlanState }) {
  const say = useSay();
  return <StatusChip tone={PLAN_TONE[p.state]}>
    {say(`p.ps.${p.state}` as WordKey)}</StatusChip>;
}

export const listHref = (): string => hrefOf("projects");
export const projectHref = (id: string): string => hrefOf("projects", id);
export const resourcesHref = (): string => hrefOf("projects", "resources");
