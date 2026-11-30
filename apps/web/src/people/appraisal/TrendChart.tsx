import { useLocale } from "../../i18n/LocaleProvider";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { viewerOf, visibilityFor } from "./access";
import { cycleViews, reviewViews, type ReviewView } from "./model";
import { ratingWords } from "./pieces";
import s from "./appraisal.module.css";

/** The person's ratings across the cycles that are shared, oldest first. */
export function trendOf(d: Parameters<typeof cycleViews>[0],
  st: Parameters<typeof cycleViews>[1], personId: string): ReviewView[] {
  return cycleViews(d, st).filter((c) => c.closed)
    .sort((a, b) => (a.sharedOn ?? "") < (b.sharedOn ?? "") ? -1 : 1)
    .flatMap((c) => reviewViews(d, st, c.spec.id)
      .filter((r) => r.employeeId === personId &&
        r.finalRating !== null));
}

const W = 420;
const H = 150;
const PAD = 28;

/**
 * Appraisal history with the trend across cycles: a small chart whose
 * marks open the review. Shown only to those who may read the person's
 * appraisals (access.ts); the IT manager sees nothing.
 */
export function TrendChart(p: { personId: string }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const v = viewerOf(data, state.role);
  const rows = trendOf(data, state, p.personId).filter((r) =>
    visibilityFor(data, v, r.employeeId, r.cycle.stage).open);
  if (rows.length === 0) {
    return <p className={s.muted}>{t("swPeopleRest.trendNone")}</p>;
  }
  const x = (i: number): number => rows.length === 1 ? W / 2
    : PAD + i * (W - 2 * PAD) / (rows.length - 1);
  const y = (n: number): number => H - PAD - (n - 1) * (H - 2 * PAD) / 4;
  const line = rows.map((r, i) => `${x(i)},${y(r.finalRating!)}`).join(" ");
  return (
    <div className={s.block} data-appraisal-trend="">
      <svg className={s.trend} viewBox={`0 0 ${W} ${H}`} role="group"
        aria-label={t("swPeopleRest.trendAria")}>
        {[1, 2, 3, 4, 5].map((n) => (
          <g key={n}>
            <line x1={PAD} x2={W - PAD} y1={y(n)} y2={y(n)}
              stroke="var(--color-divider)" />
            <text x={6} y={y(n) + 4} fontSize="12"
              fill="var(--color-text-muted)">{n}</text>
          </g>))}
        <polyline points={line} fill="none" stroke="var(--color-text)"
          strokeWidth="2" />
        {rows.map((r, i) => (
          <a key={r.id} href={hrefOf("people", "appraisal", r.id)}
            aria-label={t("swPeopleRest.trendOpen", {
              cycle: r.cycle.spec.name,
              rating: ratingWords(r.finalRating) })}>
            <circle cx={x(i)} cy={y(r.finalRating!)} r="8"
              fill="var(--color-surface)" stroke="var(--color-text)"
              strokeWidth="2" />
          </a>))}
      </svg>
      <ul className={s.rows}>
        {rows.map((r) => (
          <li key={r.id} className={s.row}>
            <a href={hrefOf("people", "appraisal", r.id)}
              className={s.rowMain}>{r.cycle.spec.name}
              <small>{ratingWords(r.finalRating)}</small></a>
          </li>))}
      </ul>
    </div>
  );
}

/** The profile's "Appraisal history": nothing at all when the viewer
 * may not read this person's appraisals (IT, a peer). */
export function AppraisalHistory(p: { personId: string }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const v = viewerOf(data, state.role);
  if (!visibilityFor(data, v, p.personId, "shared").open) return null;
  return (
    <section className={s.block} aria-labelledby="appr-hist">
      <h2 id="appr-hist"
        className={s.blockTitle}>{t("swPeopleRest.trendHistory")}</h2>
      <TrendChart personId={p.personId} />
    </section>
  );
}
