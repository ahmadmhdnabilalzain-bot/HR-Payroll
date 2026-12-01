import {
  MAX_SAMPLES_PER_SHIFT,
  trailCounts,
  type TrailRow,
} from "@payroll/time-client/location-trail";
import { ExplainLink } from "../components/explain";
import { formatDate } from "../i18n/format";
import { Empty } from "../ui/templates";
import { pointsExplain } from "./explain";
import { timeText, trackingOn } from "./model";
import { SHIFT_CAP } from "./state";
import { useTrail } from "./useTrail";
import type { MessageKey } from "../i18n/t";
import s from "./locationtrail.module.css";

/** The demo's fictional work sites, in the reader's language. */
const SITE: Record<string, MessageKey> = {
  "site-hq": "locationtrail.siteHq", "site-ad": "locationtrail.siteAd",
};

/**
 * The visible indicator on the person's own pages: "Location punching
 * on" whenever a point may be taken (company switch on and a current
 * agreement), "off" otherwise.
 */
export function Indicator() {
  const { t, w, me } = useTrail();
  const on = trackingOn(w, me);
  return (
    <div className={`${s.bar} ${on ? s.on : s.off}`} role="status"
      aria-live="polite" data-testid="lt-indicator">
      <span>{t(on ? "locationtrail.indicatorOn"
        : "locationtrail.indicatorOff")}</span>
      <span>{t(on ? "locationtrail.indicatorOnNote"
        : "locationtrail.indicatorOffNote")}</span>
    </div>
  );
}

/** The privacy note: what is recorded, who sees it, how long. */
export function PrivacyNote() {
  const { t, w } = useTrail();
  return (
    <section className={`${s.card} ${s.note}`} aria-labelledby="lt-privacy"
      data-static="">
      <h2 id="lt-privacy" className={s.title}>
        {t("locationtrail.privacyTitle")}</h2>
      <p className={s.text}>{t("locationtrail.privacyWhat",
        { cap: Math.min(SHIFT_CAP, MAX_SAMPLES_PER_SHIFT) })}</p>
      <p className={s.text}>{t("locationtrail.privacyNot")}</p>
      <p className={s.text}>{t("locationtrail.privacyWho")}</p>
      <p className={s.text}>{t("locationtrail.privacyKeep",
        { days: w.retentionDays })}</p>
      <p className={s.muted}>{t("locationtrail.fictional")}</p>
    </section>
  );
}

/** One day's trail as a list (no map), with its counts and why. */
export function TrailList(p: { rows: readonly TrailRow[]; who: string }) {
  const { t, lang, date } = useTrail();
  const c = trailCounts(p.rows);
  return (
    // A container: the one "why" button inside opens the working.
    <section className={s.card} aria-labelledby="lt-trail" data-static="">
      <h2 id="lt-trail" className={s.title}>
        {t("locationtrail.trailTitle")}: {formatDate(date, lang)}</h2>
      <dl className={s.figures}>
        <div><dt>{t("locationtrail.pointsLabel")}</dt>
          <dd>{c.total}</dd></div>
        <div><dt>{t("locationtrail.insideLabel")}</dt>
          <dd>{c.inside}</dd></div>
        <div><dt>{t("locationtrail.outsideLabel")}</dt>
          <dd>{c.outside}</dd></div>
      </dl>
      <ExplainLink explanation={pointsExplain(t, p.who, date, c)}>
        {t("locationtrail.why")}</ExplainLink>
      {p.rows.length === 0
        ? <Empty compact title={t("locationtrail.trailEmpty")} /> : (
        <ul className={s.list} aria-label={t("locationtrail.trailTitle")}
          data-testid="lt-trail">
          {p.rows.map((r) => (
            <li key={r.at} className={s.line}>
              <span>{r.placeName}</span>
              <span>{timeText(r.at)}</span>
              <span>{r.inside && r.siteId !== null
                ? t("locationtrail.inside", { site: t(SITE[r.siteId] ??
                  "locationtrail.siteOther") })
                : t("locationtrail.outside")}</span>
            </li>))}
        </ul>)}
    </section>
  );
}
