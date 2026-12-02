import {
  MAX_SAMPLES_PER_SHIFT,
  trailCounts,
  type TrailRow,
} from "@payroll/time-client/clock";
import { ExplainLink } from "../components/explain";
import { formatDate } from "../i18n/format";
import {
  Card,
  SectionHeader,
  StatTile,
  StatusChip,
  Timeline,
} from "../ui/kit";
import { MapPin } from "../ui/kit/icons";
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
 * agreement), "off" otherwise. The word and its icon carry the state;
 * the tint only helps.
 */
export function Indicator() {
  const { t, w, me } = useTrail();
  const on = trackingOn(w, me);
  return (
    <div role="status" aria-live="polite" data-testid="lt-indicator">
      <Card variant="tinted" tone={on ? "accent" : "neutral"} pad="sm"
        informational>
        <span className={s.bar}>
          <StatusChip tone={on ? "accent" : "neutral"}>
            {t(on ? "locationtrail.indicatorOn"
              : "locationtrail.indicatorOff")}</StatusChip>
          <span className={s.muted}>{t(on
            ? "locationtrail.indicatorOnNote"
            : "locationtrail.indicatorOffNote")}</span>
        </span>
      </Card>
    </div>
  );
}

/** The privacy note: what is recorded, who sees it, how long. */
export function PrivacyNote() {
  const { t, w } = useTrail();
  return (
    <Card as="section" labelledBy="lt-privacy" informational>
      <div className={s.body}>
        <SectionHeader level={2} id="lt-privacy"
          title={t("locationtrail.privacyTitle")} />
        <p className={s.text}>{t("locationtrail.privacyWhat",
          { cap: Math.min(SHIFT_CAP, MAX_SAMPLES_PER_SHIFT) })}</p>
        <p className={s.text}>{t("locationtrail.privacyNot")}</p>
        <p className={s.text}>{t("locationtrail.privacyWho")}</p>
        <p className={s.text}>{t("locationtrail.privacyKeep",
          { days: w.retentionDays })}</p>
        <p className={s.muted}>{t("locationtrail.fictional")}</p>
      </div>
    </Card>
  );
}

/** One day's trail as a timeline (no map), with its counts and why. */
export function TrailList(p: { rows: readonly TrailRow[]; who: string }) {
  const { t, lang, date } = useTrail();
  const c = trailCounts(p.rows);
  return (
    // A container: the one "why" button inside opens the working.
    <Card as="section" labelledBy="lt-trail" container>
      <div className={s.body}>
        <SectionHeader level={2} id="lt-trail" title={<>
          {t("locationtrail.trailTitle")}: {formatDate(date, lang)}</>} />
        <div className={s.figures}>
          <StatTile flat label={t("locationtrail.pointsLabel")}
            value={c.total} />
          <StatTile flat label={t("locationtrail.insideLabel")}
            value={c.inside} />
          <StatTile flat label={t("locationtrail.outsideLabel")}
            value={c.outside} />
        </div>
        <ExplainLink explanation={pointsExplain(t, p.who, date, c)}>
          {t("locationtrail.why")}</ExplainLink>
        {p.rows.length === 0
          ? <Empty compact title={t("locationtrail.trailEmpty")} /> : (
          <div data-testid="lt-trail">
            <Timeline dense label={t("locationtrail.trailTitle")}
              items={p.rows.map((r) => {
                const site = r.siteId;
                const inside = r.inside && site !== null;
                const tone = inside ? "positive" : "neutral";
                return {
                  id: r.at, date: timeText(r.at), title: r.placeName,
                  icon: MapPin, informational: true, tone,
                  meta: <StatusChip tone={tone} quiet>{inside
                    ? t("locationtrail.inside", { site: t(SITE[site] ??
                      "locationtrail.siteOther") })
                    : t("locationtrail.outside")}</StatusChip>,
                };
              })} />
          </div>)}
      </div>
    </Card>
  );
}
