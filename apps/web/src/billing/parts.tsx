import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { StatusPill, type StatusTone } from "../ui/templates";
import type { ExCtx } from "./explain";
import { hoursOf } from "./calc";
import type { RoundingMode } from "./handoff";
import { PERIODS } from "./seed";
import { clientOf, projectOf } from "./select";
import type { BillProject, ProjectStatus } from "./types";
import s from "./billing.module.css";

/** Names and words the billing screens share. */
export function useWords() {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const name = (id: string): string => data.employee(id).name[lang];
  const projectName = (p: BillProject): string => p.name[lang];
  const clientName = (p: BillProject): string =>
    clientOf(p.clientId)?.name[lang] ?? p.clientId;
  /** The names kept on a record are English; show them in the
   * reader's language from the ids. */
  const recordNames = (d: { client: { id: string; name: string };
    project: { id: string; name: string } }) => ({
    client: clientOf(d.client.id)?.name[lang] ?? d.client.name,
    project: projectOf(d.project.id)?.name[lang] ?? d.project.name });
  /** What a new record stores: the English names. */
  const recordFrom = (p: BillProject, by: string, on: string) => ({
    id: "", client: { id: p.clientId,
      name: clientOf(p.clientId)?.name.en ?? p.clientId },
    projectName: p.name.en, by, on });
  const hours = (minutes: number): string =>
    t("billing.hoursUnit", { h: hoursOf(minutes) });
  const ctx = (p: BillProject, period: string, signedOnly: boolean):
    ExCtx => ({ t, name, project: projectName(p), period, signedOnly });
  return { t, lang, name, projectName, clientName, hours, ctx,
    recordNames, recordFrom };
}

/** `2026-10` to `October 2026`, in the reader's language. */
export function monthWords(period: string, lang: "en" | "ar"): string {
  const tag = lang === "ar" ? "ar-AE-u-ca-gregory-nu-latn"
    : "en-AE-u-ca-gregory-nu-latn";
  const y = Number(period.slice(0, 4));
  const m = Number(period.slice(5, 7));
  return new Intl.DateTimeFormat(tag, { month: "long", year: "numeric",
    timeZone: "UTC" }).format(Date.UTC(y, m - 1, 15));
}

/** Earlier and later month as links (a month with no data is not a
 * link). The month is in the address, so a page can be shared. */
export function PeriodStep(p: { period: string;
  hrefFor(period: string): string }) {
  const { t, lang } = useLocale();
  const at = PERIODS.indexOf(p.period);
  const prev = PERIODS[at - 1];
  const next = PERIODS[at + 1];
  return (
    <div className={s.step} role="group"
      aria-label={t("billing.periodLabel",
        { period: monthWords(p.period, lang) })}>
      {prev === undefined ? <span className={s.stepOff}
        aria-hidden="true">‹</span> : (
        <a className={s.stepLink} href={p.hrefFor(prev)}
          aria-label={t("billing.periodPrev")}>‹</a>)}
      <strong>{monthWords(p.period, lang)}</strong>
      {next === undefined ? <span className={s.stepOff}
        aria-hidden="true">›</span> : (
        <a className={s.stepLink} href={p.hrefFor(next)}
          aria-label={t("billing.periodNext")}>›</a>)}
    </div>
  );
}

export function SignedToggle(p: { value: boolean;
  onChange(v: boolean): void }) {
  const { t } = useLocale();
  return (
    <label className={s.check}>
      <input type="checkbox" checked={p.value}
        onChange={(e) => p.onChange(e.target.checked)} />
      <span>{t("billing.signedOnly")}</span>
    </label>
  );
}

const TONE: Record<ProjectStatus, StatusTone> = { active: "ok",
  "on-hold": "warn", closed: "neutral" };
const KEY = { active: "billing.statusActive",
  "on-hold": "billing.statusHold", closed: "billing.statusClosed" } as const;

export function ProjectStatusPill(p: { status: ProjectStatus }) {
  const { t } = useLocale();
  return <StatusPill tone={TONE[p.status]}>{t(KEY[p.status])}</StatusPill>;
}

const MODE = { "half-up": "billing.modeHalfUp",
  "half-even": "billing.modeHalfEven", down: "billing.modeDown",
  up: "billing.modeUp" } as const;

export const modeKey = (m: RoundingMode) => MODE[m];

export const projectHref = (id: string, period: string): string =>
  hrefOf("billing", "project", id, period);
export const overviewHref = (period: string): string =>
  hrefOf("billing", period);
export const draftsHref = (period: string): string =>
  hrefOf("billing", "drafts", period);
export const mineHref = (period: string): string =>
  hrefOf("billing", "mine", period);
