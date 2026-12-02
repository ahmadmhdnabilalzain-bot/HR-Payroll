import { awardBadges, BADGES, type BadgeId, streakOf }
  from "@payroll/time-client/clock";
import { ExplainLink } from "../components/explain";
import type { MonthDay } from "../clock/month";
import { useDemo } from "../demo/state";
import type { MessageKey } from "../i18n/t";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, IconChip, SectionHeader, StatTile } from "../ui/kit";
import { Star, Target, TrendingUp } from "../ui/kit/icons";
import { useTimeData } from "../time/shared";
import { bestExplain, currentExplain, placeExplain } from "./explain";
import { marksOf, placeOf, streaksOf, teamOf } from "./model";
import s from "./streaks.module.css";

const BADGE: Record<BadgeId, [MessageKey, MessageKey]> = {
  "first-week": ["streaks.badgeFirst", "streaks.badgeFirstWhat"],
  "ten-in-a-row": ["streaks.badgeTen", "streaks.badgeTenWhat"],
  "twenty-in-a-row": ["streaks.badgeTwenty", "streaks.badgeTwentyWhat"],
  "steady-month": ["streaks.badgeSteady", "streaks.badgeSteadyWhat"],
};

/**
 * The on-time block on the employee's own attendance page: the current
 * and best streak, the badges earned, and (with the team leaderboard
 * on) the person's place on the list. Shown only while the streaks
 * switch is on, so the default story is unchanged. It never mentions
 * pay and never names anyone for a day that was not on time.
 */
export function StreakBlock(p: { days: readonly MonthDay[]; today: string;
  me: string }) {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const time = useTimeData();
  if (!state.streakOn) return null;
  const month = p.today.slice(0, 7);
  const marks = marksOf(p.days, p.today);
  const sum = streakOf(marks);
  const earned = awardBadges([], marks);
  const name = data.people.person(p.me)?.name.en ?? p.me;
  const place = state.boardOn ? placeOf(streaksOf(data, state, time,
    teamOf(data, state, p.me), month, p.today), p.me) : null;
  return (
    <div data-testid="streak-block">
      <Card as="section" labelledBy="streak-h" pad="md" container>
        <div className={s.stack}>
          <SectionHeader id="streak-h" title={t("streaks.block")} />
          <div className={s.figs}>
            <StatTile icon={TrendingUp} label={t("streaks.current")}
              value={sum.current} sub={<>
                <span className={s.muted}>{t("streaks.currentHint")}</span>{" "}
                <ExplainLink explanation={currentExplain(p.me, name, marks,
                  t)}>{t("streaks.why")}</ExplainLink>
              </>} />
            <StatTile icon={Target} label={t("streaks.best")}
              value={sum.best} sub={<>
                <span className={s.muted}>{t("streaks.bestHint")}</span>{" "}
                <ExplainLink explanation={bestExplain(p.me, name, marks, t)}>
                  {t("streaks.why")}</ExplainLink>
              </>} />
          </div>
          <SectionHeader level={3} title={t("streaks.badges")} />
          {earned.length === 0 ? <p className={s.muted}>
            {t("streaks.noBadges")}</p> : (
            <ul className={s.badges}>
              {BADGES.filter((b) => earned.includes(b)).map((b) => (
                <li key={b} className={s.badge}>
                  <IconChip icon={Star} tone="accent" size={28} />
                  <span><strong>{t(BADGE[b][0])}</strong>{" "}
                    <span className={s.muted}>{t(BADGE[b][1])}</span></span>
                </li>))}
            </ul>)}
          {state.boardOn && (place === null ? <p className={s.muted}>
            {t("streaks.notListed")}</p> : (
            <p className={s.note}>{t("streaks.place")}:{" "}
              {t("streaks.placeOf", { rank: place.rank, n: place.n })}{" "}
              <ExplainLink explanation={placeExplain(p.me, name,
                place.rank - 1, place.rank, t)}>{t("streaks.why")}</ExplainLink>
            </p>))}
        </div>
      </Card>
    </div>
  );
}
