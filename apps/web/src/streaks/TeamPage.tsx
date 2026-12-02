import { ExplainLink } from "../components/explain";
import { meOf, todayOf } from "../clock/model";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Outside } from "../shell/Outside";
import { useTimeData } from "../time/shared";
import { PageFoot, PageHead } from "../ui/templates";
import { Avatar, Card } from "../ui/kit";
import { currentExplain } from "./explain";
import { boardOf, mayOpenBoard, streaksOf, teamOf } from "./model";
import s from "./streaks.module.css";
import tp from "../ui/templates/templates.module.css";

/**
 * `#/streaks/team`: the team leaderboard, ranked by current on-time
 * streak. Only people with a streak of one day or more are listed; a
 * person with no streak today is not named at all. Shown only while
 * both switches are on. HR and the General manager see everyone on file;
 * a manager sees their own team; employees and IT are turned away.
 */
export function TeamPage() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const time = useTimeData();
  if (!mayOpenBoard(state.role)) {
    return (
      <section className={tp.page}>
        <Outside />
        <PageFoot />
      </section>
    );
  }
  const live = state.streakOn && state.boardOn;
  const me = meOf(data, state);
  const today = todayOf(data);
  const rows = streaksOf(data, state, time, teamOf(data, state, me),
    today.slice(0, 7), today);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const board = boardOf(rows);
  return (
    <section className={tp.page}>
      <PageHead title={t("streaks.boardTitle")}
        lede={t("streaks.boardLede")} />
      {!live ? <Card informational>
          <p className={s.muted}>{t("streaks.boardOff")}</p></Card>
        : board.length === 0 ? <Card informational>
          <p className={s.muted}>{t("streaks.boardEmpty")}</p></Card> : (
          <Card container>
            <ol className={s.list} aria-label={t("streaks.boardTitle")}>
              {board.map((r) => {
                const x = byId.get(r.id);
                return (
                  <li key={r.id} className={s.row}>
                    <span className={s.place}>{r.rank}</span>
                    <Avatar id={r.id} name={r.name} size={32} />
                    <span className={s.name}>{r.name}</span>
                    <span>{t("streaks.streakDays", { n: r.current })}</span>
                    {x !== undefined && <ExplainLink explanation={
                      currentExplain(x.id, x.name, x.marks, t)}>
                      {t("streaks.why")}</ExplainLink>}
                  </li>);
              })}
            </ol>
          </Card>)}
      <PageFoot />
    </section>
  );
}
