import { use, useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import { itemHref } from "../item/href";
import { Money } from "../ui/Money";
import { itemIdOf } from "./detect";
import { payImpact, type ImpactRow, type PayImpact, type Reason,
  type ReasonCode } from "./impact";
import { loadAbsenceFx } from "./load";
import s from "./absence.module.css";
import { Card } from "../ui/kit";

/** The notice, for the pay run before release (24bb). Suspends while
 * the engine chunk loads. HR and the General manager only: the pay
 * pages are guarded, and the IT manager gets nothing from here. */
export function usePayImpact(): PayImpact {
  const fx = use(loadAbsenceFx());
  const { data, state } = useDemo();
  return useMemo(() => payImpact(fx, data, state),
    // The notice reads these slices of the store and nothing else.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fx, data, state.absences, state.absenceMarks, state.absenceSettings,
      state.absencePolicy, state.clockNow, state.clockEvents,
      state.salaryHolds, state.payPolicy, state.requests, state.decided,
      state.ibans]);
}

const WORD: Record<ReasonCode, Parameters<T>[0]> = {
  "unpaid-leave": "absence.rUnpaid", "sick-half": "absence.rSickHalf",
  "sick-unpaid": "absence.rSickUnpaid",
  "maternity-half": "absence.rMatHalf",
  "maternity-unpaid": "absence.rMatUnpaid",
  "unauthorised": "absence.rUnauth", "deduction": "absence.rDeduct",
  "hold": "absence.rHold", "not-in-file": "absence.rNotInFile",
  "joined": "absence.rJoined", "left": "absence.rLeft",
  "proof-awaited": "absence.rProofAwaited",
  "unexplained": "absence.rUnexplained" };

const EV: Record<string, Parameters<T>[0]> = {
  record: "absence.evRecord", proof: "absence.evProof",
  clock: "absence.evClock", person: "absence.evPerson",
  request: "absence.evRequest", hold: "absence.evHold" };

export function reasonText(t: T, lang: "en" | "ar", r: Reason): string {
  const vars: Record<string, string | number> = { count: r.days,
    ...r.vars };
  if (r.vars["date"] !== undefined) {
    vars["date"] = formatDate(r.vars["date"], lang);
  }
  const text = t(WORD[r.code], vars);
  // The client's own number of days of pay per unjustified day (24bk).
  // Words only: the amount in the row is the engine's one-day figure.
  const n = r.vars["n"];
  return r.code === "unauthorised" && n !== undefined && n !== "1"
    ? `${text}. ${t("absence.unjustPolicy", { n })}` : text;
}

function Row(p: { row: ImpactRow }) {
  const { t, lang } = useLocale();
  const { row } = p;
  const { state } = useDemo();
  // Why a person is short (sick leave, a hold) is theirs and HR's.
  const why = state.role === "hr";
  const first = row.reasons[0];
  return (
    <li className={s.item} data-decide={row.decide}>
      <a className={s.who} href={why ? first?.evidence.find((e) =>
        e.kind === "person")?.href ?? "#/people" : "#/people"}>{row.name}</a>
      <span className={s.reasons}>
        {why ? row.reasons.map((r, i) => (
          <span key={`${r.code}-${i}`}>{reasonText(t, lang, r)}</span>))
          : <span>{t("absence.npfPrivate")}</span>}
      </span>
      {row.short !== null && row.short > 0n && (
        <span className={s.num}>
          <Money value={row.short} size="sm" tween={false} /></span>)}
      <span className={s.evidence}>
        {why && [...new Map(row.reasons.flatMap((r) => r.evidence)
          .map((e) => [e.kind, e])).values()].map((e) => (
          <a key={e.kind} href={e.href}>{t(EV[e.kind]!)}</a>))}
      </span>
    </li>
  );
}

/** "Not paid in full": every person below their full monthly pay, with
 * the reason, the days and the evidence. Counts come from the list. */
export function NotPaidInFull() {
  const { t } = useLocale();
  const { state } = useDemo();
  const impact = usePayImpact();
  if (state.role === "it") return null;
  const { rows } = impact;
  return (
    <section className={s.block} aria-labelledby="npf-title">
      <h3 id="npf-title" className={s.title}>
        {t("absence.npfTitle", { n: rows.length })}</h3>
      <p className={s.lede}>{t("absence.npfLede")}</p>
      <DecideFirst impact={impact} />
      {rows.length === 0 ? <p className={s.quiet}>
        {t("absence.npfNone")}</p> : (
        <ul className={s.list}>
          {rows.map((r) => <Row key={r.employeeId} row={r} />)}
        </ul>)}
      <p className={s.quiet}>{t("absence.npfNote")}</p>
    </section>
  );
}

/** Unexplained absences still open: shown first, blocks nothing. */
export function DecideFirst(p: { impact: PayImpact }) {
  const { t } = useLocale();
  const { data } = useDemo();
  const open = p.impact.decideFirst;
  if (open.length === 0) return null;
  return (
    <Card pad="none" informational><div className={s.decide} role="status">
      <strong>{t("absence.decideFirst", { n: open.length })}</strong>
      <ul>
        {open.map((u) => (
          <li key={u.key}>
            <a href={itemHref("absence", itemIdOf(u))}>
              {data.people.person(u.employeeId)?.name.en}</a>
          </li>))}
      </ul>
    </div></Card>
  );
}

/** Counts for the check row and the panel title (one source). */
export function useImpactCounts(): { people: number; decide: number } {
  const i = usePayImpact();
  return { people: i.rows.length, decide: i.decideFirst.length };
}
